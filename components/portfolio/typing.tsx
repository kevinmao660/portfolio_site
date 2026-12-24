"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./portfolio.module.css";

export type Part = string | { readonly text: string; readonly href: string };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A line of text typed up to `shown` characters. The rest is laid out but
 * transparent, so nothing jumps and screen readers still get the whole line.
 */
export function TypedParts({
  parts,
  shown,
  cursor,
}: {
  parts: readonly Part[];
  shown: number;
  cursor: boolean;
}) {
  const out: ReactNode[] = [];
  let left = shown;
  let cursorPlaced = false;

  parts.forEach((part, i) => {
    const text = typeof part === "string" ? part : part.text;
    const n = Math.max(0, Math.min(left, text.length));
    left -= text.length;
    const here = cursor && !cursorPlaced && (n < text.length || i === parts.length - 1);
    if (here) cursorPlaced = true;

    const inner = (
      <>
        <span className={styles.done}>{text.slice(0, n)}</span>
        {here ? <span className={styles.caret} aria-hidden="true" /> : null}
        {n < text.length ? <span className={styles.untyped}>{text.slice(n)}</span> : null}
      </>
    );
    out.push(
      typeof part === "string" ? (
        <span key={i}>{inner}</span>
      ) : (
        <a key={i} href={part.href} target="_blank" rel="noopener noreferrer">
          {inner}
        </a>
      ),
    );
  });

  return <>{out}</>;
}

/** Types a section heading the first time it scrolls into view. */
export function TypedHeading({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // null: show the whole line (server render, reduced motion, finished).
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !("IntersectionObserver" in window)) return;
    // Already on screen at load: leave it alone rather than blanking it.
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;

    let timer: number | undefined;
    let typed = 0;
    const step = () => {
      typed += 1;
      setShown(typed < text.length ? typed : null);
      if (typed < text.length) timer = window.setTimeout(step, 90);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        step();
      },
      { threshold: 1 },
    );
    queueMicrotask(() => setShown(0));
    io.observe(el);

    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [text]);

  return (
    <h2 ref={ref} className={className}>
      <TypedParts parts={[text]} shown={shown ?? text.length} cursor={shown !== null && shown > 0} />
    </h2>
  );
}
