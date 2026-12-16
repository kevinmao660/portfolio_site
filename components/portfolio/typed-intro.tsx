"use client";

import { useEffect, useState } from "react";
import styles from "./portfolio.module.css";

type Props = {
  titleLines: string[];
  intro: string;
};

const TITLE_MS = 110;
const INTRO_MS = 14;
const GAP_MS = 250;

/**
 * Types the name, then the intro, on load. Any key press, click, wheel or touch
 * finishes it at once. A hidden copy of each line holds the layout, so the page
 * doesn't jump while the visible copy grows.
 */
export function TypedIntro({ titleLines, intro }: Props) {
  const title = titleLines.join("\n");
  const jobs = [title, intro];

  // job: which line is typing; chars: how much of it is out. "static" = show as-is.
  const [state, setState] = useState<{ job: number; chars: number } | "static">({
    job: 0,
    chars: 0,
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setState("static"));
      return;
    }

    const texts = [title, intro];
    let job = 0;
    let chars = 0;
    let skip = false;
    let timer: number | undefined;

    const onSkip = () => {
      skip = true;
    };
    const events = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onSkip, { once: true, passive: true }));

    const step = () => {
      const text = texts[job];
      chars = skip ? text.length : chars + 1;
      setState({ job, chars });
      if (chars < text.length) {
        timer = window.setTimeout(step, job === 0 ? TITLE_MS : INTRO_MS);
      } else if (job + 1 < texts.length) {
        job += 1;
        chars = 0;
        timer = window.setTimeout(step, skip ? 0 : GAP_MS);
      }
    };
    timer = window.setTimeout(step, 0);

    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, onSkip));
    };
  }, [title, intro]);

  const isStatic = state === "static";
  const shown = (index: number) => {
    if (isStatic) return jobs[index];
    if (index < state.job) return jobs[index];
    if (index === state.job) return jobs[index].slice(0, state.chars);
    return "";
  };
  const cursorOn = (index: number) => !isStatic && index === state.job;

  return (
    <>
      <h1 className={`${styles.h1} ${styles.type} ${isStatic ? styles.static : ""}`}>
        <span className={styles.srOnly}>{titleLines.join(" ")}</span>
        <span className={styles.ghost} aria-hidden="true">
          {titleLines.map((line, i) => (
            <span key={line}>
              {i > 0 ? <br /> : null}
              {line}
            </span>
          ))}
        </span>
        <span className={styles.live} aria-hidden="true">
          <span className={styles.typed}>{shown(0)}</span>
          {cursorOn(0) ? <span className={styles.cursor} /> : null}
        </span>
      </h1>
      <p className={`${styles.intro} ${styles.type} ${isStatic ? styles.static : ""}`}>
        <span className={styles.srOnly}>{intro}</span>
        <span className={styles.ghost} aria-hidden="true">
          {intro}
        </span>
        <span className={styles.live} aria-hidden="true">
          <span className={styles.typed}>{shown(1)}</span>
          {cursorOn(1) ? <span className={styles.cursor} /> : null}
        </span>
      </p>
    </>
  );
}
