"use client";

import { useEffect, useRef } from "react";
import styles from "./portfolio.module.css";

/*
 * The Fidelity database health platform, as 4,000-odd dots: every table is a
 * dot, grouped into its schema's block. One loop tells the story.
 *
 *  Before: one huge script works through every table of every schema in order
 *  while the clock runs past twenty minutes.
 *  After: ad hoc checks target only what they need and run threaded. The first
 *  hits a handful of schemas at once; one schema fails and is isolated while
 *  the others finish. The second runs one rule across every schema, touching
 *  only the relevant tables in each, in waves. The clock reads seconds.
 *
 * The schema sizes are an invented stand-in; the totals match the real
 * "4,000+ tables, 30+ schemas". Canvas 2D, ink on white.
 */

const SCHEMAS = 32;
const CAPACITY = 144; // a 12 × 12 grid per block

/** Deterministic table counts per schema, summing to about 4,000. */
const COUNTS = (() => {
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const raw = Array.from({ length: SCHEMAS }, () => 70 + rand() * 74);
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((r) => Math.min(CAPACITY, Math.round((r / total) * 4012)));
})();
const OFFSETS = COUNTS.map((_, i) => COUNTS.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = COUNTS.reduce((a, b) => a + b, 0);

/** First ad hoc check: these schemas, all their tables. One of them fails. */
const TARGETED = [2, 5, 9, 14, 19, 23, 28];
const FAILS = 14;
const FAIL_AT = 0.55;
/** Second ad hoc check: one rule, every schema, roughly one table in six. */
const ruleHits = (schema: number, k: number) => {
  // A scattered, repeatable pick, the way a rule matches some tables and not others.
  const x = Math.sin(schema * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x) < 0.17;
};
const THREADS = 8;

// The loop, in seconds.
const T = {
  sweepEnd: 6.5, // before: one script, in order
  sweepHold: 7.7,
  clearEnd: 8.3,
  adhoc1End: 9.6, // after: targeted schemas, threaded
  adhoc1Hold: 10.9,
  adhoc2End: 12.5, // after: one rule, all schemas
  end: 15.4,
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mmss = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function HealthGrid() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;

    function draw(t: number) {
      const c = ctx!;
      c.clearRect(0, 0, w, h);
      const small = w / dpr < 600;
      const cols = small ? 4 : 8;
      const rows = SCHEMAS / cols;
      const top = 56 * dpr;
      const bottom = 44 * dpr;
      const side = 4 * dpr;
      const gap = (small ? 8 : 12) * dpr;
      // Blocks reshape to fill the space: pick how many dots wide each block is
      // so the dots come out as large as both dimensions allow.
      const cellW = (w - 2 * side - (cols - 1) * gap) / cols;
      const cellH = (h - top - bottom - (rows - 1) * gap) / rows;
      let across = 12;
      let pitch = 0;
      for (let g = 7; g <= 16; g++) {
        const p = Math.min(cellW / g, cellH / Math.ceil(CAPACITY / g));
        if (p > pitch) {
          pitch = p;
          across = g;
        }
      }
      const blockW = across * pitch;
      const blockH = Math.ceil(CAPACITY / across) * pitch;
      const gridW = cols * blockW + (cols - 1) * gap;
      const gridH = rows * blockH + (rows - 1) * gap;
      const x0 = (w - gridW) / 2;
      const dot = Math.max(1, pitch * 0.58);
      const blockXY = (b: number) => [x0 + (b % cols) * (blockW + gap), top + Math.floor(b / cols) * (blockH + gap)];

      // What each block is doing at time t.
      const before = t < T.clearEnd;
      const fade = t >= T.sweepHold && t < T.clearEnd ? 1 - (t - T.sweepHold) / (T.clearEnd - T.sweepHold) : 1;
      const sweep = clamp(t / T.sweepEnd) * TOTAL; // dots done by the one big script
      const active: number[] = [];
      let failed = false;

      const a1 = clamp((t - T.clearEnd) / (T.adhoc1End - T.clearEnd - 0.2));
      const a2start = T.adhoc1Hold;
      const wave = (b: number) => a2start + Math.floor(b / THREADS) * 0.38;
      const a2 = (b: number) => clamp((t - wave(b)) / 0.32);

      // Dots, bucketed by ink so each bucket is one fill.
      const buckets: number[][] = [[], [], []]; // idle, done, checking
      for (let b = 0; b < SCHEMAS; b++) {
        const [bx, by] = blockXY(b);
        const n = COUNTS[b];
        let blockActive = false;
        for (let k = 0; k < n; k++) {
          let state = 0;
          if (before) {
            const g = OFFSETS[b] + k;
            if (g < sweep - 6) state = fade > 0.5 ? 1 : 0;
            else if (g < sweep) {
              state = 2;
              blockActive = true;
            }
          } else {
            // After: first check, then the rule across everything.
            const inFirst = TARGETED.includes(b);
            if (inFirst) {
              const reach = b === FAILS ? Math.min(a1, FAIL_AT) : a1;
              if (k < reach * n) state = 1;
              if (a1 > 0 && a1 < 1 && k >= reach * n && b !== FAILS) blockActive = true;
              if (b === FAILS && a1 >= FAIL_AT) failed = true;
            }
            if (ruleHits(b, k) && b !== FAILS) {
              const p = a2(b);
              if (p >= 1 || (p > 0 && k / n < p)) state = 1;
              if (p > 0 && p < 1) blockActive = true;
            }
          }
          buckets[state].push(bx + (k % across) * pitch, by + Math.floor(k / across) * pitch);
        }
        if (blockActive) active.push(b);
      }
      const inks = [0.1, before ? 0.82 * fade + 0.1 * (1 - fade) : 0.82, 0.45];
      buckets.forEach((xy, s) => {
        c.fillStyle = `rgba(0,0,0,${inks[s]})`;
        c.beginPath();
        for (let i = 0; i < xy.length; i += 2) c.rect(xy[i], xy[i + 1], dot, dot);
        c.fill();
      });

      // Corner brackets on every block being checked right now: one at a time
      // before, up to THREADS at once after.
      c.strokeStyle = "#000";
      c.lineWidth = 1.5 * dpr;
      const arm = Math.min(10 * dpr, Math.min(blockW, blockH) * 0.2);
      const pad = 4 * dpr;
      c.beginPath();
      for (const b of active.slice(0, before ? 1 : THREADS)) {
        const [bx, by] = blockXY(b);
        const [l, tp, r, bt] = [bx - pad, by - pad, bx + blockW + pad, by + blockH + pad];
        for (const [x, y, dx, dy] of [
          [l, tp, 1, 1],
          [r, tp, -1, 1],
          [l, bt, 1, -1],
          [r, bt, -1, -1],
        ]) {
          c.moveTo(x + dx * arm, y);
          c.lineTo(x, y);
          c.lineTo(x, y + dy * arm);
        }
      }
      c.stroke();

      // The failed schema: crossed out, the rest carry on.
      if (failed) {
        const [bx, by] = blockXY(FAILS);
        c.strokeStyle = "#000";
        c.lineWidth = 1.5 * dpr;
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + blockW, by + blockH);
        c.moveTo(bx + blockW, by);
        c.lineTo(bx, by + blockH);
        c.stroke();
      }

      // HUD: what is running, and the clock.
      const font = (px: number, weight = 400) => `${weight} ${px * dpr}px "IBM Plex Mono", ui-monospace, monospace`;
      c.fillStyle = "#000";
      c.font = font(small ? 10 : 11, 600);
      const mode = before ? "BEFORE · ONE SCRIPT, EVERY TABLE, IN ORDER" : t < T.adhoc1Hold ? "AFTER · AD HOC CHECK · 7 SCHEMAS · THREADED" : "AFTER · AD HOC CHECK · ONE RULE, ALL SCHEMAS";
      c.fillText(mode, x0, 20 * dpr);
      c.fillStyle = "#767676";
      c.font = font(small ? 9.5 : 10.5);
      c.fillText("4,000+ TABLES · 30+ SCHEMAS", x0, 38 * dpr);

      const clock = before
        ? t < T.sweepEnd
          ? mmss(clamp(t / T.sweepEnd) * 20 * 60)
          : "20:00+"
        : `00:0${Math.min(9, Math.floor(clamp((t - T.clearEnd) / (T.adhoc2End - T.clearEnd)) * 4) + 1)}`;
      c.fillStyle = "#000";
      c.font = font(small ? 18 : 24, 600);
      const cw = c.measureText(clock).width;
      c.fillText(clock, x0 + gridW - cw, 30 * dpr);

      // Caption under the grid.
      let caption = "";
      if (t >= T.sweepEnd && t < T.clearEnd) caption = "Every table, every time. Twenty minutes and counting.";
      else if (t >= T.adhoc1End - 0.3 && t < T.adhoc1Hold) caption = "One schema failed. It's isolated; the rest finished.";
      else if (t >= T.adhoc2End) caption = "Only the checks you need, in parallel. 20+ min → seconds.";
      if (caption) {
        c.fillStyle = "#000";
        c.font = font(small ? 10 : 12);
        c.fillText(caption, x0, top + gridH + 26 * dpr);
      }
    }

    let raf = 0;
    let start = 0;
    let running = false;
    const tick = (now: number) => {
      if (!start) start = now;
      draw(((now - start) / 1000) % T.end);
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (running || calm) return;
      running = true;
      start = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(r.width * dpr));
      h = Math.max(1, Math.round(r.height * dpr));
      canvas.width = w;
      canvas.height = h;
      if (calm || !running) draw(calm ? T.end - 0.5 : 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.2 });
    io.observe(canvas);
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className={`${styles.tracking} ${styles.trackingLight} ${styles.healthCanvas}`}
      role="img"
      aria-label="Illustration: about 4,000 tables as dots in 32 schema blocks. Before, one script checks every table in order and takes over twenty minutes. After, ad hoc checks run only what they need, threaded; one schema fails and is isolated while the rest finish, in seconds."
    />
  );
}
