"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  boxText,
  frameLabel,
  LINE,
  noteText,
  pathD,
  pathLength,
  placeLabel,
  targetBox,
  type DiagramSpec,
  type PlacedText,
} from "./diagram-rules";
import { diagramSpecs, type DiagramName } from "./diagram-specs";
import styles from "./portfolio.module.css";

const d = (ms: number) => ({ "--d": `${Math.round(ms)}ms` }) as CSSProperties;

/** Units per second a travelling dot moves; durations are clamped so short hops still read. */
const DOT_SPEED = 170;
const RING_S = 1.1;

/**
 * Draw-in schedule: boxes outline one after another, their text rises in once
 * the outline lands, then the arrows draw and their labels follow. Returns
 * per-element delays (ms) and when the whole thing has settled.
 */
function schedule(spec: DiagramSpec) {
  const boxStep = Math.min(70, 700 / Math.max(1, spec.boxes.length));
  const wireStart = spec.boxes.length * boxStep + 250;
  const wireStep = Math.min(60, 700 / Math.max(1, spec.wires.length));
  const box = spec.boxes.map((_, i) => i * boxStep);
  const wire = spec.wires.map((_, i) => wireStart + i * wireStep);
  const settled = wireStart + spec.wires.length * wireStep + 600;
  return { box, wire, settled };
}

/**
 * Travelling-dot timing per arrow: travel time from its length, a short rest,
 * and a staggered start so the diagram never pulses in lockstep.
 */
function flows(spec: DiagramSpec, startS: number) {
  return spec.wires.flatMap((wire, i) => {
    if (wire.still) return [];
    const travel = Math.min(3, Math.max(0.9, pathLength(wire.points) / DOT_SPEED));
    const rest = 0.5 + ((i * 0.13) % 0.4);
    const period = travel + rest;
    const start = startS + ((i * 0.53) % 2.2);
    return [{ wire, travel, period, start, target: targetBox(spec, wire) }];
  });
}

function Text({
  t,
  className,
  delay,
  fill,
}: {
  t: PlacedText;
  className: string;
  delay: number;
  fill?: string;
}) {
  return (
    <text
      className={className}
      x={t.x}
      y={t.y}
      textAnchor={t.anchor}
      // Inline, because the .s class colour would beat a fill attribute.
      style={fill ? { ...d(delay), fill } : d(delay)}
    >
      {t.lines.length === 1
        ? t.lines[0]
        : t.lines.map((line, i) => (
            <tspan key={line} x={t.x} dy={i === 0 ? 0 : LINE * t.size}>
              {line}
            </tspan>
          ))}
    </text>
  );
}

/**
 * Renders one architecture diagram from its spec. It draws itself the first
 * time it is 35% in view, then dots start travelling the arrows and each box
 * pulses as a dot lands on it. The server renders it fully drawn; reduced
 * motion leaves it drawn with no dots. Dots pause while off screen.
 */
export function Diagram({ name }: { name: DiagramName }) {
  const spec = diagramSpecs[name];
  const ref = useRef<SVGSVGElement>(null);
  const times = schedule(spec);
  const dots = flows(spec, times.settled / 1000);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }
    svg.classList.add(styles.pre);
    let played = false;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible && !played) {
          played = true;
          svg.getBoundingClientRect(); // commit the hidden state before playing
          svg.classList.replace(styles.pre, styles.on);
          svg.querySelectorAll<SVGAnimationElement>("[data-start]").forEach((el) => {
            el.beginElementAt(Number(el.dataset.start));
          });
        }
        if (played) {
          if (visible) svg.unpauseAnimations();
          else svg.pauseAnimations();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(svg);
    return () => io.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      className={styles.dg}
      viewBox={`0 0 ${spec.width} ${spec.height}`}
      role="img"
      aria-label={spec.label}
    >
      {spec.frames?.map((f) => (
        <g key={f.label}>
          <rect
            className={styles.frame}
            x={f.x}
            y={f.y}
            width={f.w}
            height={f.h}
            fill="none"
            stroke="#999"
            strokeDasharray="4 4"
            style={d(0)}
          />
          <Text t={frameLabel(f)} className={styles.fl} delay={200} />
        </g>
      ))}

      {spec.boxes.map((b, i) => (
        <g key={b.id}>
          <rect
            className={b.dashed ? styles.frame : styles.box}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            fill={b.ink ? "#000" : "#fff"}
            stroke="#000"
            strokeWidth={1.3}
            strokeDasharray={b.dashed ? "5 4" : undefined}
            pathLength={b.dashed ? undefined : 1}
            style={d(times.box[i])}
          />
          {boxText(b).map((t, k) => (
            <Text
              key={t.lines[0]}
              t={t}
              className={k === 0 ? styles.t : styles.s}
              delay={times.box[i] + 260 + k * 60}
              fill={b.ink ? (k === 0 ? "#fff" : "#ccc") : undefined}
            />
          ))}
        </g>
      ))}

      {spec.wires.map((w, i) => {
        const label = placeLabel(w);
        return (
          <g key={pathD(w.points)}>
            <path
              className={styles.wire}
              d={pathD(w.points)}
              fill="none"
              stroke="#000"
              markerEnd="url(#ah)"
              markerStart={w.twoWay ? "url(#ah)" : undefined}
              pathLength={1}
              style={d(times.wire[i])}
            />
            {label ? <Text t={label} className={styles.l} delay={times.wire[i] + 380} /> : null}
          </g>
        );
      })}

      {spec.notes?.map((n) => (
        <Text key={n.text} t={noteText(n)} className={styles.l} delay={times.settled - 300} />
      ))}

      {/* Live data-flow cues: a dot travels each arrow, and its target box pulses as it lands. */}
      <g aria-hidden="true">
        {dots.map(({ wire, travel, period, start, target }) => {
          const a = travel / period;
          const ring = Math.min(RING_S, period - 0.05) / period;
          const key = pathD(wire.points);
          return (
            <g key={key}>
              <circle r={3} opacity={0}>
                <animateMotion
                  path={key}
                  dur={`${period}s`}
                  keyPoints="0;1;1"
                  keyTimes={`0;${a};1`}
                  calcMode="spline"
                  keySplines="0.42 0 0.58 1;0 0 1 1"
                  repeatCount="indefinite"
                  begin="indefinite"
                  data-start={start}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.9;0.9;0;0"
                  keyTimes={`0;${0.12 * a};${0.88 * a};${a};1`}
                  dur={`${period}s`}
                  repeatCount="indefinite"
                  begin="indefinite"
                  data-start={start}
                />
              </circle>
              {target ? (
                // The ring grows evenly outward (not a scale, which would stretch
                // wide boxes sideways) and fades as the dot lands.
                <rect
                  x={target.x}
                  y={target.y}
                  width={target.w}
                  height={target.h}
                  fill="none"
                  stroke="#000"
                  opacity={0}
                >
                  {(
                    [
                      ["opacity", "0;0.4;0;0"],
                      ["x", `${target.x};${target.x - 4};${target.x - 8};${target.x - 8}`],
                      ["y", `${target.y};${target.y - 4};${target.y - 8};${target.y - 8}`],
                      ["width", `${target.w};${target.w + 8};${target.w + 16};${target.w + 16}`],
                      ["height", `${target.h};${target.h + 8};${target.h + 16};${target.h + 16}`],
                    ] as const
                  ).map(([attr, values]) => (
                    <animate
                      key={attr}
                      attributeName={attr}
                      values={values}
                      keyTimes={`0;${0.25 * ring};${ring};1`}
                      dur={`${period}s`}
                      repeatCount="indefinite"
                      begin="indefinite"
                      data-start={start + travel}
                    />
                  ))}
                </rect>
              ) : null}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The arrowhead every diagram's arrows point at. Render once per page. */
export function DiagramDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <marker
          id="ah"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0L8 4L0 8z" />
        </marker>
      </defs>
    </svg>
  );
}
