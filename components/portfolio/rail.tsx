"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./portfolio.module.css";
import { TypedHeading } from "./typing";

const NAV_HEIGHT = 56;
/** Must match the media query that pins `.pin` in portfolio.module.css. */
const WIDE = "(min-width: 900px) and (min-height: 620px)";
/**
 * Share of each panel-to-panel stretch of scrolling spent holding still at
 * either end, so every panel rests fully in view for a moment instead of the
 * track sliding continuously.
 */
const HOLD = 0.18;

/** Maps raw scroll progress (0..1) to track position, with a hold at each panel. */
function dwell(f: number, n: number) {
  if (n < 2) return 0;
  const steps = n - 1;
  const x = f * steps;
  const i = Math.min(Math.floor(x), steps - 1);
  const t = Math.min(1, Math.max(0, (x - i - HOLD) / (1 - 2 * HOLD)));
  const eased = t * t * (3 - 2 * t); // smoothstep
  return (i + eased) / steps;
}

type Props = {
  id: string;
  title: string;
  /** One <article className={styles.panel}> per panel. */
  children: ReactNode;
};

/**
 * On big screens the section is pinned while vertical scrolling moves its panels
 * sideways: the section is made tall enough that each extra panel costs one
 * viewport of scroll. Smaller screens get the panels stacked.
 */
export function Rail({ id, title, children }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    const count = countRef.current;
    const bar = barRef.current;
    if (!section || !pin || !track || !count || !bar) return;

    const wide = window.matchMedia(WIDE);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panels = Array.from(track.children) as HTMLElement[];
    const n = panels.length;
    const pad = (k: number) => String(k).padStart(2, "0");
    let frame = 0;

    const move = () => {
      frame = 0;
      if (!wide.matches) return;
      const span = (n - 1) * window.innerHeight;
      const top = section.getBoundingClientRect().top;
      const f = span > 0 ? Math.min(1, Math.max(0, (NAV_HEIGHT - top) / span)) : 0;
      const pos = dwell(f, n);
      const width = document.documentElement.clientWidth;
      track.style.transform = `translate3d(${-pos * (n - 1) * width}px,0,0)`;
      bar.style.transform = `scaleX(${n > 1 ? pos : 1})`;
      count.textContent = `${pad(Math.round(pos * (n - 1)) + 1)} / ${pad(n)}`;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(move);
    };

    const size = () => {
      track.style.transform = "";
      section.style.height = wide.matches
        ? `${window.innerHeight - NAV_HEIGHT + (n - 1) * window.innerHeight}px`
        : "";
      move();
    };

    // Tabbing into a panel scrolls the page to where that panel is at rest.
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!wide.matches || !target?.matches(":focus-visible")) return;
      const panel = target.closest("article");
      const index = panel ? panels.indexOf(panel) : -1;
      if (index < 0) return;
      pin.scrollLeft = 0;
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, sectionTop - NAV_HEIGHT + index * window.innerHeight);
    };

    // Panels that start out of view animate in when they arrive.
    let io: IntersectionObserver | undefined;
    if (!calm && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add(styles.shown);
            io?.unobserve(e.target);
          }
        },
        { threshold: 0.15 },
      );
      size(); // place the track first so "in view" is measured where panels really are
      for (const panel of panels) {
        const r = panel.getBoundingClientRect();
        const onScreen =
          r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0;
        if (onScreen) continue;
        panel.classList.add(styles.armed);
        io.observe(panel);
      }
    }

    size();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", size);
    wide.addEventListener("change", size);
    section.addEventListener("focusin", onFocusIn);
    return () => {
      window.cancelAnimationFrame(frame);
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", size);
      wide.removeEventListener("change", size);
      section.removeEventListener("focusin", onFocusIn);
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.rail} id={id} aria-label={title}>
      <div ref={pinRef} className={styles.pin}>
        <div className={styles.head}>
          <TypedHeading text={title} className={styles.h2} />
          <span ref={countRef} className={`${styles.count} ${styles.label}`} aria-hidden="true" />
        </div>
        <div className={styles.progress} aria-hidden="true">
          <i ref={barRef} />
        </div>
        <div ref={trackRef} className={styles.track}>
          {children}
        </div>
      </div>
    </section>
  );
}
