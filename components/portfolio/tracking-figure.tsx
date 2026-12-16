"use client";

import { useEffect, useRef } from "react";
import { BONES, J, JOINTS, kickPoint, N, NO_CONTOUR, skin, solveBicycle, SURFACE, type V3 } from "./tracking-body";
import styles from "./portfolio.module.css";

/*
 * A player as a tracking system sees one, mid bicycle kick: the body from
 * tracking-body.ts hanging horizontal in the air, kicking leg overhead meeting
 * the ball, drawn as a point cloud with a skeleton while the camera circles.
 * Around it: contour rings, a scan plane sweeping down the body, echolocation
 * rings on the ground, drifting particles, and detection boxes on the player
 * and the ball. Original, procedural, black and white. No 3D library.
 */

// ---------- the component ----------

/** Seconds for the camera to go once around him. */
const ORBIT_S = 16;
const START_YAW = 0.6;

/*
 * The pitch around him, at real scale: he is inside the six-yard box with his
 * back to goal, so the ball he sends over his head is goal-bound. The goal line
 * runs along z = GOAL_Z; the field extends toward +z.
 */
const GOAL_Z = -6.2;
const GOAL_W = 7.32;
const GOAL_H = 2.44;
const NET_DEPTH = 1.8;
type Seg3 = [V3, V3];
const line = (a: V3, b: V3): Seg3 => [a, b];
const rect = (x0: number, x1: number, z0: number, z1: number): Seg3[] => [
  line([x0, 0, z0], [x1, 0, z0]),
  line([x1, 0, z0], [x1, 0, z1]),
  line([x1, 0, z1], [x0, 0, z1]),
  line([x0, 0, z1], [x0, 0, z0]),
];
/** Pitch markings, drawn as dotted lines on the grass. */
const MARKINGS: Seg3[] = [
  line([-16, 0, GOAL_Z], [16, 0, GOAL_Z]), // goal line
  ...rect(-9.16, 9.16, GOAL_Z, GOAL_Z + 5.5).slice(0, 3), // six-yard box
  ...rect(-20.16, 20.16, GOAL_Z, GOAL_Z + 16.5).slice(0, 3), // penalty area
];
const SPOT: V3 = [0, 0, GOAL_Z + 11];
/** Posts and crossbar. */
const FRAME: Seg3[] = [
  line([-GOAL_W / 2, 0, GOAL_Z], [-GOAL_W / 2, GOAL_H, GOAL_Z]),
  line([GOAL_W / 2, 0, GOAL_Z], [GOAL_W / 2, GOAL_H, GOAL_Z]),
  line([-GOAL_W / 2, GOAL_H, GOAL_Z], [GOAL_W / 2, GOAL_H, GOAL_Z]),
];
/** The net: a grid over the back, roof and sides of the goal. */
const NET: Seg3[] = (() => {
  const out: Seg3[] = [];
  const back = GOAL_Z - NET_DEPTH;
  const step = 0.4;
  for (let x = -GOAL_W / 2; x <= GOAL_W / 2 + 1e-6; x += step) {
    out.push(line([x, 0, back], [x, GOAL_H * 0.8, back])); // back, vertical
    out.push(line([x, GOAL_H * 0.8, back], [x, GOAL_H, GOAL_Z])); // roof
  }
  for (let y = 0; y <= GOAL_H * 0.8 + 1e-6; y += step) {
    out.push(line([-GOAL_W / 2, y, back], [GOAL_W / 2, y, back])); // back, horizontal
  }
  for (const x of [-GOAL_W / 2, GOAL_W / 2]) {
    for (let z = back; z <= GOAL_Z + 1e-6; z += step) {
      out.push(line([x, 0, z], [x, GOAL_H * 0.8 + ((z - back) / NET_DEPTH) * GOAL_H * 0.2, z])); // sides
    }
    out.push(line([x, GOAL_H * 0.8, back], [x, GOAL_H, GOAL_Z]));
    out.push(line([x, 0, back], [x, 0, GOAL_Z]));
  }
  return out;
})();

/** The ball: points on a sphere (Fibonacci spiral), sitting on the kicking foot. */
const BALL_R = 0.11;
const BALL = (() => {
  const n = 420;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    out[i * 3] = Math.cos(a) * r * BALL_R;
    out[i * 3 + 1] = y * BALL_R;
    out[i * 3 + 2] = Math.sin(a) * r * BALL_R;
  }
  return out;
})();
const MAX_PARTICLES = 1600;

export function TrackingFigure({ label, theme = "dark" }: { label: string; theme?: "dark" | "light" }) {
  const dark = theme === "dark";
  /** The ink colour as an "r,g,b" triple: white on the black stage, black on the page. */
  const INK = dark ? "255,255,255" : "0,0,0";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(rect.width * dpr));
      h = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      if (calm || !running) draw(0, elapsed);
    };

    let running = false;
    let elapsed = 0;

    const world = new Float32Array(N * 3);
    const prev = new Float32Array(N * 3);
    const screen = new Float32Array(N * 3); // x, y, depth-brightness
    let hasPrev = false;

    // Particles: position, velocity, age, lifetime.
    const px = new Float32Array(MAX_PARTICLES * 3);
    const pv = new Float32Array(MAX_PARTICLES * 3);
    const age = new Float32Array(MAX_PARTICLES);
    const life = new Float32Array(MAX_PARTICLES).fill(0);
    let next = 0;

    const D = 4.4;
    const target: V3 = [0, 1.25, 0];

    /** The camera sits a little above him, looking down, so the pitch reads as a plane. */
    const TILT = 0.22;
    function project(p: V3, yaw: number) {
      const x = p[0] - target[0];
      const y = p[1] - target[1];
      const z = p[2] - target[2];
      const cx = x * Math.cos(yaw) - z * Math.sin(yaw);
      const toward = x * Math.sin(yaw) + z * Math.cos(yaw);
      const cy = y * Math.cos(TILT) - toward * Math.sin(TILT);
      const cz = D - (y * Math.sin(TILT) + toward * Math.cos(TILT));
      const f = Math.min(h * 1.35, w * 1.6);
      return [w * 0.5 + (f * cx) / cz, h * 0.44 - (f * cy) / cz, cz] as const;
    }

    let frame = 0;

    function draw(dt: number, elapsed: number) {
      // The camera circles him once every ORBIT_S seconds.
      const yaw = START_YAW + (elapsed / ORBIT_S) * Math.PI * 2;
      const small = w / dpr < 600;
      const solved = solveBicycle(elapsed);
      // The ball sits on the instep, nudged up so the foot meets its underside.
      const kick = kickPoint(solved);
      const ballC: V3 = [kick[0], kick[1] + BALL_R * 0.9, kick[2]];
      skin(solved, world);

      ctx!.globalCompositeOperation = "source-over";
      if (dark) {
        ctx!.fillStyle = "#000";
        ctx!.fillRect(0, 0, w, h);
      } else {
        ctx!.clearRect(0, 0, w, h);
      }
      // Overlapping points build up: brighter on black, darker on white.
      ctx!.globalCompositeOperation = dark ? "lighter" : "multiply";

      // The pitch: markings, then the goal behind him. Anything behind the
      // camera is skipped; everything fades with distance.
      const NEAR = 0.4;
      const fade = (cz: number, base: number) => base * Math.min(1, Math.max(0.15, 1.3 - cz / 13));
      const segments = (segs: Seg3[], base: number, width: number) => {
        for (const [a, b] of segs) {
          const [ax, ay, az] = project(a, yaw);
          const [bx, by, bz] = project(b, yaw);
          if (az < NEAR || bz < NEAR) continue;
          ctx!.strokeStyle = `rgba(${INK},${fade((az + bz) / 2, base)})`;
          ctx!.lineWidth = width * dpr;
          ctx!.beginPath();
          ctx!.moveTo(ax, ay);
          ctx!.lineTo(bx, by);
          ctx!.stroke();
        }
      };
      // Markings as dotted chalk: points every 15 cm.
      ctx!.fillStyle = `rgb(${INK})`;
      for (const [a, b] of MARKINGS) {
        const steps = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.15);
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const [sx, sy, cz] = project([a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t], yaw);
          if (cz < NEAR) continue;
          ctx!.globalAlpha = fade(cz, 0.45);
          ctx!.fillRect(sx, sy, 1.3 * dpr, 1.3 * dpr);
        }
      }
      {
        const [sx, sy, cz] = project(SPOT, yaw);
        if (cz > NEAR) {
          ctx!.globalAlpha = fade(cz, 0.6);
          ctx!.fillRect(sx - 1.5 * dpr, sy - 1.5 * dpr, 3 * dpr, 3 * dpr);
        }
      }
      ctx!.globalAlpha = 1;
      segments(NET, 0.09, 0.8);
      segments(FRAME, 0.75, 2);

      const pelvis = solved.pos[J.pelvis];
      const foot: V3 = [pelvis[0], 0, pelvis[2]];
      for (let k = 0; k < 3; k++) {
        const p = ((elapsed / 2.4 + k / 3) % 1 + 1) % 1;
        const radius = 0.15 + p * 1.9;
        const alpha = 0.55 * (1 - p) * (1 - p);
        const dots = 140;
        ctx!.fillStyle = `rgba(${INK},${alpha})`;
        ctx!.beginPath();
        for (let i = 0; i < dots; i++) {
          const a = (i / dots) * Math.PI * 2;
          if (Math.sin(a * 3 + k) < -0.55) continue; // broken arcs, not full circles
          const [sx, sy] = project([foot[0] + Math.cos(a) * radius, 0.01, foot[2] + Math.sin(a) * radius], yaw);
          ctx!.rect(sx, sy, 1.6 * dpr, 1.6 * dpr);
        }
        ctx!.fill();
      }

      // Project the body; brightness by depth and by the scan plane.
      const scanY = 2.05 - ((elapsed % 2.6) / 1.7) * 2.2; // sweeps top to bottom, then rests below
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        const p: V3 = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]];
        const [sx, sy, cz] = project(p, yaw);
        const depth = Math.min(1, Math.max(0, (D + 0.45 - cz) / 0.9));
        const scan = Math.max(0, 1 - Math.abs(p[1] - scanY) / 0.06);
        screen[i * 3] = sx;
        screen[i * 3 + 1] = sy;
        screen[i * 3 + 2] = 0.22 + 0.5 * depth + 0.9 * scan;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }

      // Contour rings: faint lines through each ring of points.
      ctx!.lineWidth = 0.8 * dpr;
      ctx!.strokeStyle = `rgba(${INK},0.07)`;
      ctx!.beginPath();
      let start = 0;
      for (let i = 1; i <= N; i++) {
        if (i === N || SURFACE.ring[i] !== SURFACE.ring[start]) {
          if (!NO_CONTOUR[SURFACE.piece[start]]) {
            ctx!.moveTo(screen[start * 3], screen[start * 3 + 1]);
            for (let k = start + 1; k < i; k++) ctx!.lineTo(screen[k * 3], screen[k * 3 + 1]);
            ctx!.closePath();
          }
          start = i;
        }
      }
      ctx!.stroke();

      // Glow: every point again, larger and faint, so the body reads as lit.
      // Only on black: on white the same pass reads as a grey haze.
      if (dark) {
        const halo = 4 * dpr;
        ctx!.fillStyle = `rgba(${INK},0.035)`;
        ctx!.beginPath();
        for (let i = 0; i < N; i++) {
          ctx!.rect(screen[i * 3] - halo / 2, screen[i * 3 + 1] - halo / 2, halo, halo);
        }
        ctx!.fill();
      }

      // Points, bucketed by brightness so each bucket is one fill.
      const BUCKETS = 6;
      // Finer points on small canvases, where the body would otherwise clot.
      const size = (small ? 0.9 : 1.2) * dpr;
      for (let b = 0; b < BUCKETS; b++) {
        const lo = (b / BUCKETS) * 1.6;
        const hi = ((b + 1) / BUCKETS) * 1.6;
        ctx!.fillStyle = `rgba(${INK},${Math.min(1, (lo + hi) / 2) * (dark ? 1 : 0.7)})`;
        ctx!.beginPath();
        for (let i = 0; i < N; i++) {
          const v = screen[i * 3 + 2];
          if (v < lo || (v >= hi && b < BUCKETS - 1)) continue;
          ctx!.rect(screen[i * 3] - size / 2, screen[i * 3 + 1] - size / 2, size, size);
        }
        ctx!.fill();
      }

      // The ball: brighter on the side facing the camera.
      let bMinX = Infinity;
      let bMinY = Infinity;
      let bMaxX = -Infinity;
      let bMaxY = -Infinity;
      for (const [lo, hi, alpha] of [[-Infinity, 0, 0.35], [0, Infinity, 0.95]] as const) {
        ctx!.fillStyle = `rgba(${INK},${alpha})`;
        ctx!.beginPath();
        for (let i = 0; i < BALL.length / 3; i++) {
          const p: V3 = [ballC[0] + BALL[i * 3], ballC[1] + BALL[i * 3 + 1], ballC[2] + BALL[i * 3 + 2]];
          const [sx, sy, cz] = project(p, yaw);
          const [, , cc] = project(ballC, yaw);
          const facing = cc - cz; // > 0: on the near half
          if (facing < lo || facing >= hi) continue;
          ctx!.rect(sx - size / 2, sy - size / 2, size, size);
          bMinX = Math.min(bMinX, sx);
          bMaxX = Math.max(bMaxX, sx);
          bMinY = Math.min(bMinY, sy);
          bMaxY = Math.max(bMaxY, sy);
        }
        ctx!.fill();
      }

      // Particles shed by fast-moving surface points, drifting off and fading.
      if (dt > 0 && hasPrev) {
        for (let tries = 0; tries < 40; tries++) {
          const i = (Math.random() * N) | 0;
          const vx = (world[i * 3] - prev[i * 3]) / dt;
          const vy = (world[i * 3 + 1] - prev[i * 3 + 1]) / dt;
          const vz = (world[i * 3 + 2] - prev[i * 3 + 2]) / dt;
          const speed = Math.hypot(vx, vy, vz);
          if (Math.random() > Math.min(0.9, 0.04 + speed * 0.12)) continue;
          const p = next;
          next = (next + 1) % MAX_PARTICLES;
          px[p * 3] = world[i * 3];
          px[p * 3 + 1] = world[i * 3 + 1];
          px[p * 3 + 2] = world[i * 3 + 2];
          pv[p * 3] = -vx * 0.18 + (Math.random() - 0.5) * 0.3 - 0.35;
          pv[p * 3 + 1] = -vy * 0.18 + (Math.random() - 0.5) * 0.3;
          pv[p * 3 + 2] = -vz * 0.18 + (Math.random() - 0.5) * 0.3 - 0.2;
          age[p] = 0;
          life[p] = 1.2 + Math.random() * 1.4;
        }
      }
      ctx!.beginPath();
      ctx!.fillStyle = `rgba(${INK},0.5)`;
      for (let p = 0; p < MAX_PARTICLES; p++) {
        if (age[p] >= life[p]) continue;
        age[p] += dt;
        const k = Math.exp(-dt * 0.9);
        pv[p * 3] *= k;
        pv[p * 3 + 1] *= k;
        pv[p * 3 + 2] *= k;
        px[p * 3] += pv[p * 3] * dt;
        px[p * 3 + 1] += pv[p * 3 + 1] * dt;
        px[p * 3 + 2] += pv[p * 3 + 2] * dt;
        const fade = 1 - age[p] / life[p];
        if (fade <= 0.05) continue;
        const [sx, sy] = project([px[p * 3], px[p * 3 + 1], px[p * 3 + 2]], yaw);
        const s = (0.8 + fade * 1.4) * dpr;
        ctx!.rect(sx, sy, s, s);
      }
      ctx!.fill();
      prev.set(world);
      hasPrev = true;

      // Skeleton overlay: bones and keypoints.
      const joint = (name: string) => project(solved.pos[J[name]], yaw);
      ctx!.strokeStyle = `rgba(${INK},0.55)`;
      ctx!.lineWidth = dpr;
      ctx!.beginPath();
      for (const [a, b] of BONES) {
        const [ax, ay] = joint(a);
        const [bx, by] = joint(b);
        ctx!.moveTo(ax, ay);
        ctx!.lineTo(bx, by);
      }
      ctx!.stroke();
      ctx!.fillStyle = `rgb(${INK})`;
      ctx!.beginPath();
      for (const j of JOINTS) {
        const [sx, sy] = joint(j.name);
        const k = (small ? 2.6 : 4) * dpr;
        ctx!.rect(sx - k / 2, sy - k / 2, k, k);
      }
      ctx!.fill();

      // Detection box with corner brackets, and a little HUD.
      ctx!.globalCompositeOperation = "source-over";
      const pad = 14 * dpr;
      const bx = minX - pad;
      const by = minY - pad;
      const bw = maxX - minX + 2 * pad;
      const bh = maxY - minY + 2 * pad;
      const c = 12 * dpr;
      ctx!.strokeStyle = `rgba(${INK},0.9)`;
      ctx!.lineWidth = 1.5 * dpr;
      ctx!.beginPath();
      for (const [x, y, dx, dy] of [
        [bx, by, 1, 1],
        [bx + bw, by, -1, 1],
        [bx, by + bh, 1, -1],
        [bx + bw, by + bh, -1, -1],
      ]) {
        ctx!.moveTo(x + dx * c, y);
        ctx!.lineTo(x, y);
        ctx!.lineTo(x, y + dy * c);
      }
      ctx!.stroke();
      const bp = 8 * dpr;
      const bc = 6 * dpr;
      const [qx, qy, qw, qh] = [bMinX - bp, bMinY - bp, bMaxX - bMinX + 2 * bp, bMaxY - bMinY + 2 * bp];
      ctx!.lineWidth = dpr;
      ctx!.beginPath();
      for (const [x, y, dx, dy] of [
        [qx, qy, 1, 1],
        [qx + qw, qy, -1, 1],
        [qx, qy + qh, 1, -1],
        [qx + qw, qy + qh, -1, -1],
      ]) {
        ctx!.moveTo(x + dx * bc, y);
        ctx!.lineTo(x, y);
        ctx!.lineTo(x, y + dy * bc);
      }
      ctx!.stroke();
      ctx!.font = `${10 * dpr}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx!.fillStyle = `rgba(${INK},0.8)`;
      // Under the box: the ball sits at the top, where its own tag goes.
      ctx!.fillText("PLAYER 07 · 0.98", bx, by + bh + 16 * dpr);
      ctx!.fillStyle = `rgba(${INK},0.6)`;
      // Beside the ball's box, clear of the kicking leg below it.
      ctx!.fillText("BALL · 0.99", qx + qw + 6 * dpr, qy + 10 * dpr);
      ctx!.fillStyle = `rgba(${INK},0.45)`;
      ctx!.fillText(label.toUpperCase(), 16 * dpr, h - 16 * dpr);
      const frameText = `FRAME ${String(frame).padStart(6, "0")}`;
      ctx!.fillText(frameText, w - 16 * dpr - ctx!.measureText(frameText).width, h - 16 * dpr);
    }

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      frame = Math.floor(elapsed * 25);
      draw(dt, elapsed);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || calm) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), {
      threshold: 0.05,
    });
    io.observe(canvas);
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
    };
  }, [label, dark, INK]);

  return (
    <canvas
      ref={canvasRef}
      className={`${styles.tracking} ${dark ? "" : styles.trackingLight}`}
      role="img"
      aria-label="Illustration: a player rendered the way a tracking system sees one, as a point-cloud body with a skeleton, mid-kick"
    />
  );
}
