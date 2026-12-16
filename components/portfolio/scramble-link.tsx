"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./portfolio.module.css";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>";

/** Nav link whose letters scramble and resolve left to right on hover or focus. */
export function ScrambleLink({ href, text }: { href: string; text: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [shown, setShown] = useState(text);
  const [width, setWidth] = useState<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const run = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.clearInterval(timer.current);
    // Lock the width so the scrambled letters don't shove the other links around.
    setWidth(ref.current?.offsetWidth);
    let i = 0;
    timer.current = window.setInterval(() => {
      i += 0.5;
      if (i >= text.length) {
        window.clearInterval(timer.current);
        setShown(text);
        setWidth(undefined);
        return;
      }
      setShown(
        Array.from(text, (c, n) =>
          n < i ? c : CHARS[Math.floor(Math.random() * CHARS.length)],
        ).join(""),
      );
    }, 30);
  };

  return (
    <a
      ref={ref}
      href={href}
      className={styles.navLink}
      style={width ? { width } : undefined}
      aria-label={text}
      onMouseEnter={run}
      onFocus={run}
    >
      {shown}
    </a>
  );
}
