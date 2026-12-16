"use client";

import { useEffect, useState, type CSSProperties } from "react";
import styles from "./portfolio.module.css";

/*
 * Buckets, acted out: one thought typed in a breath, split by a single model
 * call into separate items, previewed, filed only when Create is pressed, one
 * misfiled item corrected (and the correction remembered), then a proposal to
 * split a bucket that keeps collecting the same kind of thing. The content is
 * an invented example; the loop is how the app works.
 *
 * Everything is placed in container units (cqw/cqh) so the scene scales with
 * whatever box it is given.
 */

const THOUGHT = "dentist thursday 3pm, ask sam about the deck, buckets for recipes?";
const PIECES = ["dentist thursday 3pm", "ask sam about the deck", "buckets for recipes?"];

const BUCKETS = ["Health", "Work", "Ideas"] as const;
type Bucket = (typeof BUCKETS)[number];

/** What was already in each bucket before this thought. */
const EXISTING: Record<Bucket, string[]> = {
  Health: ["refill prescription", "book physio", "10k steps", "new running shoes", "sleep by 12"],
  Work: ["Q3 review notes", "send invoice", "1:1 agenda", "fix flaky deploy", "reply to recruiter"],
  Ideas: ["dumpling recipe", "portfolio redesign", "sourdough recipe", "bike route to campus"],
};

/** The three new items: where the model files them first, and where they belong. */
const ITEMS: { text: string; tags: string; first: Bucket; final: Bucket }[] = [
  { text: "Dentist", tags: "task · Thu 3pm", first: "Health", final: "Health" },
  { text: "Ask Sam about the deck", tags: "follow-up", first: "Work", final: "Work" },
  { text: "Buckets for recipes", tags: "idea", first: "Work", final: "Ideas" },
];

/** The beats of one loop, and how long each holds (ms). */
const BEATS = [
  { name: "type", ms: 2600 },
  { name: "split", ms: 1300 },
  { name: "preview", ms: 1600 },
  { name: "create", ms: 1500 },
  { name: "correct", ms: 2300 },
  { name: "suggest", ms: 2800 },
  { name: "reset", ms: 700 },
] as const;
type Beat = (typeof BEATS)[number]["name"];
const at = (beat: Beat) => BEATS.findIndex((b) => b.name === beat);

// Layout, in container units.
const COL_LEFT = (i: number) => 4 + i * 31.33;
const COL_W = 29.33;
const COL_TOP = 43;
/** Bucket lists use fixed spacing: a header, then one item every SLOT px. */
const HEAD = 37;
const SLOT = 54;
const slotTop = (k: number) => `calc(${COL_TOP}cqh + ${HEAD + 9 + k * SLOT}px)`;
const ROW_TOP = 24;

export function BucketsDemo() {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(0);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setCalm(true));
      return;
    }
    let timer: number;
    let typing: number | undefined;
    let i = 0;
    const run = () => {
      const beat = BEATS[i];
      setStep(i);
      if (beat.name === "type") {
        setTyped(0);
        let n = 0;
        typing = window.setInterval(() => {
          n += 1;
          setTyped(n);
          if (n >= THOUGHT.length) window.clearInterval(typing);
        }, Math.floor((beat.ms - 500) / THOUGHT.length));
      }
      timer = window.setTimeout(() => {
        window.clearInterval(typing);
        i = (i + 1) % BEATS.length;
        run();
      }, beat.ms);
    };
    timer = window.setTimeout(run, 0);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(typing);
    };
  }, []);

  // Reduced motion: the finished state, held.
  const s = calm ? at("suggest") : step;
  const shown = calm ? THOUGHT.length : step === at("type") ? typed : THOUGHT.length;
  const resetting = !calm && step === at("reset");

  // Where each new item is right now.
  const placeOf = (k: number): Bucket | null =>
    s < at("create") ? null : s < at("correct") ? ITEMS[k].first : ITEMS[k].final;
  const newIn = (b: Bucket) => ITEMS.filter((_, k) => placeOf(k) === b);
  const slotOf = (k: number) => {
    const b = placeOf(k)!;
    return ITEMS.filter((_, j) => j < k && placeOf(j) === b).length;
  };

  const pos = (left: number, top: number, width: number): CSSProperties => ({
    left: `${left}cqw`,
    top: `${top}cqh`,
    width: `${width}cqw`,
  });

  return (
    <div className={`${styles.bk} ${resetting ? styles.bkResetting : ""}`} aria-hidden="true">
      {/* The input: one breath, typed. */}
      <div className={styles.bkInput} style={pos(4, 5, 92)}>
        <span className={styles.label}>Say it</span>
        <div className={styles.bkThought}>
          {s >= at("split")
            ? PIECES.map((piece, k) => (
                <span key={piece}>
                  <span
                    className={styles.bkPiece}
                    style={{ transitionDelay: `${k * 0.25}s` }}
                    data-on={s >= at("split") ? "" : undefined}
                  >
                    {piece}
                  </span>
                  {k < PIECES.length - 1 ? ", " : ""}
                </span>
              ))
            : THOUGHT.slice(0, shown)}
          {s === at("type") ? <span className={styles.cursor} /> : null}
        </div>
      </div>

      {/* The row under the input: the preview, then the correction note, then a proposal. */}
      <div
        className={styles.bkRow}
        style={pos(4, ROW_TOP, 92)}
        data-on={s === at("preview") ? "" : undefined}
      >
        <span className={styles.label}>One call · {PIECES.length} items · nothing saved yet</span>
        <span className={styles.bkButton} data-pressed={s === at("preview") ? "" : undefined}>
          Create
        </span>
      </div>
      <div className={styles.bkRow} style={pos(4, ROW_TOP, 92)} data-on={s === at("correct") ? "" : undefined}>
        <span className={styles.label}>Moved to Ideas · correction saved · next sort follows you</span>
      </div>
      <div className={styles.bkRow} style={pos(4, ROW_TOP, 92)} data-on={s === at("suggest") ? "" : undefined}>
        <span className={styles.bkAsk}>Ideas keeps collecting recipes. Split them into their own bucket?</span>
        <span className={styles.bkButtons}>
          <span className={styles.bkButton}>Create</span>
          <span className={`${styles.bkButton} ${styles.bkGhost}`}>Not now</span>
        </span>
      </div>

      {/* The buckets: existing items in a list that slides down as new ones land on top. */}
      {BUCKETS.map((b, i) => (
        <div key={b} className={styles.bkColumn} style={{ ...pos(COL_LEFT(i), COL_TOP, COL_W), height: `${96 - COL_TOP}cqh` }}>
          <div className={styles.bkHead}>
            <span>{b}</span>
            <span className={styles.bkCount}>{EXISTING[b].length + newIn(b).length}</span>
          </div>
          <div className={styles.bkList} style={{ paddingTop: newIn(b).length * SLOT + 9 }}>
            {EXISTING[b].map((text) => (
              <div key={text} className={`${styles.bkCard} ${styles.bkOld}`}>
                {text}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* The new items: previewed under the input, then filed, then one corrected. */}
      {ITEMS.map((item, k) => {
        const place = placeOf(k);
        const previewing = s >= at("preview") && place === null;
        const left = place ? COL_LEFT(BUCKETS.indexOf(place)) + 1.5 : 4 + k * 31.33;
        const width = place ? COL_W - 3 : COL_W;
        const moving = s === at("correct") && item.first !== item.final;
        return (
          <div
            key={item.text}
            className={`${styles.bkCard} ${moving ? styles.bkMoving : ""}`}
            style={{
              ...pos(left, 0, width),
              top: place ? slotTop(slotOf(k)) : `${ROW_TOP + 7}cqh`,
              opacity: previewing || place ? 1 : 0,
              transitionDelay: s === at("create") ? `${k * 0.15}s` : "0s",
            }}
          >
            <strong>{item.text}</strong>
            <span>{item.tags}</span>
          </div>
        );
      })}

      <span className={`${styles.label} ${styles.bkNote}`}>Example</span>
    </div>
  );
}
