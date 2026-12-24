"use client";

import { useEffect, useState } from "react";
import styles from "./portfolio.module.css";
import { TypedParts, type Part } from "./typing";

type Props = {
  titleLines: string[];
  columns: readonly { readonly paragraphs: readonly (readonly Part[])[] }[];
  outro: string;
};

const TITLE_MS = 110;
const TEXT_MS = 14;
const GAP_MS = 250;

const lengthOf = (parts: readonly Part[]) =>
  parts.reduce((n, p) => n + (typeof p === "string" ? p : p.text).length, 0);

/**
 * Types the name, then the text under it, on load. Any key press, click, wheel
 * or touch finishes it at once.
 */
export function TypedIntro({ titleLines, columns, outro }: Props) {
  const title = titleLines.join("\n");
  const lines: (readonly Part[])[] = [...columns.flatMap((c) => c.paragraphs), [outro]];
  const total = title.length + lines.reduce((n, l) => n + lengthOf(l), 0);

  // Characters typed so far, name first; "static" = show as-is.
  const [chars, setChars] = useState<number | "static">(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setChars("static"));
      return;
    }

    let typed = 0;
    let skip = false;
    let timer: number | undefined;

    const onSkip = () => {
      skip = true;
    };
    const events = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onSkip, { once: true, passive: true }));

    const step = () => {
      typed = skip ? total : typed + 1;
      setChars(typed);
      if (typed >= total) return;
      const delay = typed < title.length ? TITLE_MS : typed === title.length ? GAP_MS : TEXT_MS;
      timer = window.setTimeout(step, delay);
    };
    timer = window.setTimeout(step, 0);

    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, onSkip));
    };
  }, [title, total]);

  const isStatic = chars === "static";
  const typed = isStatic ? total : chars;

  // Where each line starts in the overall count.
  const starts = lines.map((_, i) =>
    lines.slice(0, i).reduce((n, l) => n + lengthOf(l), title.length),
  );
  const line = (i: number) => (
    <TypedParts
      parts={lines[i]}
      shown={typed - starts[i]}
      cursor={
        !isStatic &&
        typed > starts[i] &&
        (typed <= starts[i] + lengthOf(lines[i]) && (typed < total || i === lines.length - 1))
      }
    />
  );

  let next = 0;

  return (
    <>
      <h1 className={`${styles.h1} ${styles.type} ${isStatic ? styles.static : ""}`}>
        <span className={styles.srOnly}>{titleLines.join(" ")}</span>
        <span className={styles.ghost} aria-hidden="true">
          {titleLines.map((l, i) => (
            <span key={l}>
              {i > 0 ? <br /> : null}
              {l}
            </span>
          ))}
        </span>
        <span className={styles.live} aria-hidden="true">
          <span className={styles.typed}>{title.slice(0, typed)}</span>
          {!isStatic && typed <= title.length ? <span className={styles.cursor} /> : null}
        </span>
      </h1>
      <div className={styles.columns}>
        {columns.map((column, c) => (
          <div key={c}>
            {column.paragraphs.map((_, p) => (
              <p key={p}>{line(next++)}</p>
            ))}
          </div>
        ))}
      </div>
      <p className={styles.outro}>{line(lines.length - 1)}</p>
    </>
  );
}
