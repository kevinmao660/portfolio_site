"use client";

import { useEffect, useState } from "react";
import styles from "./portfolio.module.css";

type Props = {
  titleLines: string[];
};

const TITLE_MS = 110;

/**
 * Types the name on load. Any key press, click, wheel or touch finishes it at
 * once. A hidden copy holds the layout, so the page doesn't jump while the
 * visible copy grows.
 */
export function TypedIntro({ titleLines }: Props) {
  const title = titleLines.join("\n");

  // Characters typed so far; "static" = show as-is.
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
      typed = skip ? title.length : typed + 1;
      setChars(typed);
      if (typed < title.length) timer = window.setTimeout(step, TITLE_MS);
    };
    timer = window.setTimeout(step, 0);

    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, onSkip));
    };
  }, [title]);

  const isStatic = chars === "static";

  return (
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
        <span className={styles.typed}>{isStatic ? title : title.slice(0, chars)}</span>
        {isStatic ? null : <span className={styles.cursor} />}
      </span>
    </h1>
  );
}
