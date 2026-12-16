/**
 * Rules for the architecture diagrams, as code.
 *
 * Specs (diagram-specs.ts) only say what is connected and what each arrow is
 * called. Everything about how text is sized and where an arrow's label sits
 * comes from here, so every diagram follows the same rules. `checkDiagram`
 * enforces them: run `npm run check:diagrams` after editing a spec.
 *
 * All sizes are in viewBox units. The diagrams render at roughly 1 unit = 1px on
 * a 1440×900 screen; VIEWPORTS below says exactly how big they get.
 *
 * THE RULES
 *  1. Type scale. Box titles 14, box subtitles 11, arrow labels 11, frame
 *     labels 10 caps. Nothing smaller. Box text never wraps.
 *  2. Rendered floor. At each viewport in VIEWPORTS, an arrow label must render
 *     at least MIN_PX on screen. A diagram that is too wide for that has to get
 *     narrower, not get smaller text.
 *  3. One spot per label. A label sits beside one straight run of its arrow:
 *     above or below a horizontal run, centred on it; left or right of a
 *     vertical run, centred on it. GAP from its own arrow, always.
 *  4. The label has to fit its run. Along a horizontal run, the label is at
 *     least RUN_MARGIN shorter than the run at each end so it never sits over
 *     an arrowhead. Beside a vertical run, the text block is no taller than the
 *     run.
 *  5. Breathing room. A label keeps CLEAR from every box, every other arrow,
 *     every other label, every frame edge and the diagram's edge.
 *  6. Short labels. At most MAX_CHARS per line and MAX_LINES lines.
 *  7. Clean arrows. Arrows run horizontal or vertical (fan-outs may angle),
 *     never pass through a solid box (a dashed box is a layer or boundary,
 *     so crossing it is the point), and parallel arrows stay at least
 *     WIRE_SPACING apart.
 *  8. Box text fits. Title and subtitle fit inside the box with BOX_PAD on
 *     each side; boxes are at least BOX_MIN_H tall.
 */

export type Pt = readonly [number, number];
export type Side = "above" | "below" | "left" | "right";

export type Box = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  /** Filled black: the box the diagram is about. */
  ink?: boolean;
  /** Dashed outline: something outside the system, or a cross-cutting layer. */
  dashed?: boolean;
};

/** A dashed region grouping boxes, labelled inside its top-right corner. */
export type Frame = { x: number; y: number; w: number; h: number; label: string };

export type Wire = {
  /** Corner points, first to last. The arrowhead is at the last point. */
  points: readonly Pt[];
  /** One entry per line. */
  label?: readonly string[];
  /** Which side of the run the label sits on. Defaults: above / right. */
  side?: Side;
  /** Index of the straight run the label sits beside. Defaults to the longest. */
  segment?: number;
  /** Arrowheads at both ends. */
  twoWay?: boolean;
  /** No travelling dot on this arrow. */
  still?: boolean;
};

/** Free text, e.g. a caption under a column of boxes. */
export type Note = { x: number; y: number; text: string; anchor?: "start" | "middle" | "end" };

export type DiagramSpec = {
  width: number;
  height: number;
  /** The accessible description: what the diagram shows, in a sentence. */
  label: string;
  boxes: readonly Box[];
  frames?: readonly Frame[];
  wires: readonly Wire[];
  notes?: readonly Note[];
};

// ---------- rule constants ----------

export const TYPE = { title: 14, sub: 11, label: 11, frame: 10 } as const;
/** IBM Plex Mono: every glyph is 0.6em wide, so text widths are exact. */
export const CHAR = 0.6;
export const LINE = 1.3;
export const ASCENT = 0.78;
export const DESCENT = 0.22;
export const GAP = 6;
export const CLEAR = 4;
export const RUN_MARGIN = 12;
export const MAX_CHARS = 26;
export const MAX_LINES = 2;
export const WIRE_SPACING = 12;
export const BOX_PAD = 10;
export const BOX_MIN_H = { withSub: 48, titleOnly: 36 } as const;
/** Smallest on-screen size an arrow label may render at. */
export const MIN_PX = 8;

/**
 * Inner size of the diagram box when a panel is pinned, measured in the
 * browser. Update these if the panel layout in portfolio.module.css changes.
 */
export const VIEWPORTS = [
  { name: "1440×900", w: 774, h: 669 },
  { name: "1280×800", w: 734, h: 604 },
  { name: "1279×720", w: 845, h: 540 },
  { name: "1024×768", w: 590, h: 588 },
] as const;

// ---------- geometry ----------

export type Rect = { x: number; y: number; w: number; h: number };
type Seg = readonly [Pt, Pt];

export const textWidth = (text: string, size: number) => Array.from(text).length * CHAR * size;

export function segmentsOf(points: readonly Pt[]): Seg[] {
  return points.slice(1).map((p, i) => [points[i], p] as const);
}

const segLength = ([a, b]: Seg) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function pathD(points: readonly Pt[]) {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
}

export function pathLength(points: readonly Pt[]) {
  return segmentsOf(points).reduce((sum, s) => sum + segLength(s), 0);
}

function inflate(r: Rect, by: number): Rect {
  return { x: r.x - by, y: r.y - by, w: r.w + 2 * by, h: r.h + 2 * by };
}

function rectsOverlap(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Does the segment pass through the open interior of the rect? */
function segHitsRect([a, b]: Seg, r: Rect) {
  // Liang–Barsky clip against the rect; any positive-length overlap counts.
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const edges: [number, number][] = [
    [-dx, a[0] - r.x],
    [dx, r.x + r.w - a[0]],
    [-dy, a[1] - r.y],
    [dy, r.y + r.h - a[1]],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q <= 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 >= t1) return false;
  }
  return (t1 - t0) * segLength([a, b]) > 0.5;
}

// ---------- layout: where text goes ----------

export type PlacedText = {
  /** Baseline of the first line. */
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  lines: readonly string[];
  size: number;
  bbox: Rect;
};

function blockHeight(lines: number, size: number) {
  return (lines - 1) * LINE * size + size;
}

function textBlock(
  lines: readonly string[],
  size: number,
  x: number,
  firstBaseline: number,
  anchor: PlacedText["anchor"],
): PlacedText {
  const w = Math.max(...lines.map((l) => textWidth(l, size)));
  const left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  const top = firstBaseline - ASCENT * size;
  const h = (lines.length - 1) * LINE * size + (ASCENT + DESCENT) * size;
  return { x, y: firstBaseline, anchor, lines, size, bbox: { x: left, y: top, w, h } };
}

export function labelRun(wire: Wire): number {
  if (wire.segment !== undefined) return wire.segment;
  const segs = segmentsOf(wire.points);
  let best = 0;
  segs.forEach((s, i) => {
    if (segLength(s) > segLength(segs[best])) best = i;
  });
  return best;
}

/** Rule 3: the label sits beside one straight run, centred, GAP away. */
export function placeLabel(wire: Wire): PlacedText | undefined {
  if (!wire.label?.length) return undefined;
  const size = TYPE.label;
  const [a, b] = segmentsOf(wire.points)[labelRun(wire)];
  const n = wire.label.length;
  if (a[1] === b[1]) {
    const cx = (a[0] + b[0]) / 2;
    const side = wire.side ?? "above";
    const first =
      side === "below"
        ? a[1] + GAP + ASCENT * size
        : a[1] - GAP - DESCENT * size - (n - 1) * LINE * size;
    return textBlock(wire.label, size, cx, first, "middle");
  }
  const midY = (a[1] + b[1]) / 2;
  const first = midY - blockHeight(n, size) / 2 + ASCENT * size;
  const side = wire.side ?? "right";
  return side === "left"
    ? textBlock(wire.label, size, a[0] - GAP, first, "end")
    : textBlock(wire.label, size, a[0] + GAP, first, "start");
}

export function boxText(box: Box): PlacedText[] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  if (!box.sub) {
    return [textBlock([box.title], TYPE.title, cx, cy + (ASCENT - 0.5) * TYPE.title, "middle")];
  }
  // Title and subtitle as one block, centred in the box.
  const total = TYPE.title + 5 + TYPE.sub;
  const top = cy - total / 2;
  return [
    textBlock([box.title], TYPE.title, cx, top + ASCENT * TYPE.title, "middle"),
    textBlock([box.sub], TYPE.sub, cx, top + TYPE.title + 5 + ASCENT * TYPE.sub, "middle"),
  ];
}

export function frameLabel(frame: Frame): PlacedText {
  return textBlock(
    [frame.label],
    TYPE.frame,
    frame.x + frame.w - 10,
    frame.y + 10 + ASCENT * TYPE.frame,
    "end",
  );
}

export function noteText(note: Note): PlacedText {
  return textBlock([note.text], TYPE.label, note.x, note.y, note.anchor ?? "start");
}

/** The box an arrow lands on, if any: its last point sits on that box's edge. */
export function targetBox(spec: DiagramSpec, wire: Wire): Box | undefined {
  const [x, y] = wire.points[wire.points.length - 1];
  return spec.boxes.find(
    (b) =>
      x >= b.x - 1 &&
      x <= b.x + b.w + 1 &&
      y >= b.y - 1 &&
      y <= b.y + b.h + 1 &&
      (Math.abs(x - b.x) <= 1 ||
        Math.abs(x - b.x - b.w) <= 1 ||
        Math.abs(y - b.y) <= 1 ||
        Math.abs(y - b.y - b.h) <= 1),
  );
}

// ---------- the checker ----------

export function checkDiagram(name: string, spec: DiagramSpec): string[] {
  const problems: string[] = [];
  const say = (msg: string) => problems.push(`${name}: ${msg}`);
  const frames = spec.frames ?? [];
  const canvas: Rect = { x: 0, y: 0, w: spec.width, h: spec.height };

  // Rule 2: rendered size at each viewport.
  for (const vp of VIEWPORTS) {
    const scale = Math.min(vp.w / spec.width, vp.h / spec.height);
    const px = TYPE.label * scale;
    if (px < MIN_PX) {
      say(
        `labels render at ${px.toFixed(1)}px on ${vp.name} (floor ${MIN_PX}px); ` +
          `the diagram is too big for its box: ${spec.width}×${spec.height}`,
      );
    }
  }

  // Rule 8: box text fits.
  for (const box of spec.boxes) {
    const need = box.sub ? BOX_MIN_H.withSub : BOX_MIN_H.titleOnly;
    if (box.h < need) say(`box "${box.title}" is ${box.h} tall, needs ${need}`);
    for (const t of boxText(box)) {
      if (t.bbox.w > box.w - 2 * BOX_PAD) {
        say(`"${t.lines[0]}" is ${t.bbox.w.toFixed(0)} wide, box "${box.title}" fits ${box.w - 2 * BOX_PAD}`);
      }
    }
  }

  const wireSegs = spec.wires.map((w) => segmentsOf(w.points));
  const labels = spec.wires.map(placeLabel);
  const named = (i: number) => `label "${spec.wires[i].label?.join(" ")}"`;

  // Everything a label must keep clear of, besides its own run.
  const others: { what: string; rect: Rect }[] = [
    ...spec.boxes.map((b) => ({ what: `box "${b.title}"`, rect: b as Rect })),
    ...frames.map((f) => ({ what: `frame "${f.label}" label`, rect: frameLabel(f).bbox })),
    ...(spec.notes ?? []).map((n) => ({ what: `note "${n.text}"`, rect: noteText(n).bbox })),
  ];

  labels.forEach((label, i) => {
    if (!label) return;
    const wire = spec.wires[i];
    const who = named(i);

    // Rule 6.
    if (label.lines.length > MAX_LINES) say(`${who} has ${label.lines.length} lines (max ${MAX_LINES})`);
    for (const line of label.lines) {
      if (Array.from(line).length > MAX_CHARS) say(`${who}: "${line}" is over ${MAX_CHARS} chars`);
    }

    // Rule 4: fits its run.
    const run = wireSegs[i][labelRun(wire)];
    const [a, b] = run;
    if (a[1] === b[1]) {
      const room = Math.abs(b[0] - a[0]) - 2 * RUN_MARGIN;
      if (label.bbox.w > room) say(`${who} is ${label.bbox.w.toFixed(0)} wide; its run leaves ${room.toFixed(0)}`);
    } else if (label.bbox.h > Math.abs(b[1] - a[1])) {
      say(`${who} is ${label.bbox.h.toFixed(0)} tall; its run is ${Math.abs(b[1] - a[1])}`);
    }

    // Rule 5: clearance.
    const zone = inflate(label.bbox, CLEAR);
    const inside = inflate(canvas, -2);
    if (
      label.bbox.x < inside.x ||
      label.bbox.y < inside.y ||
      label.bbox.x + label.bbox.w > inside.x + inside.w ||
      label.bbox.y + label.bbox.h > inside.y + inside.h
    ) {
      say(`${who} runs off the edge of the diagram`);
    }
    for (const o of others) {
      if (rectsOverlap(zone, o.rect)) say(`${who} is within ${CLEAR} of ${o.what}`);
    }
    labels.forEach((other, j) => {
      if (j <= i || !other) return;
      if (rectsOverlap(zone, other.bbox)) say(`${who} is within ${CLEAR} of ${named(j)}`);
    });
    wireSegs.forEach((segs, j) =>
      segs.forEach((s, k) => {
        if (j === i && k === labelRun(wire)) return;
        if (segHitsRect(s, zone)) {
          say(`${who} is within ${CLEAR} of ${j === i ? "another run of its own arrow" : `arrow ${j}`}`);
        }
      }),
    );
    for (const f of frames) {
      const edges: Seg[] = [
        [[f.x, f.y], [f.x + f.w, f.y]],
        [[f.x + f.w, f.y], [f.x + f.w, f.y + f.h]],
        [[f.x, f.y + f.h], [f.x + f.w, f.y + f.h]],
        [[f.x, f.y], [f.x, f.y + f.h]],
      ];
      if (edges.some((e) => segHitsRect(e, zone))) say(`${who} crosses the "${f.label}" frame edge`);
    }
  });

  // Rule 7: arrows avoid boxes and each other.
  wireSegs.forEach((segs, i) => {
    for (const s of segs) {
      const [a, b] = s;
      const straight = a[0] === b[0] || a[1] === b[1];
      if (!straight && segs.length > 1) say(`arrow ${i} has a diagonal run inside a multi-run path`);
      for (const box of spec.boxes) {
        if (box.dashed) continue;
        if (segHitsRect(s, inflate(box, -1))) say(`arrow ${i} passes through box "${box.title}"`);
      }
    }
  });
  for (let i = 0; i < wireSegs.length; i++) {
    for (let j = i + 1; j < wireSegs.length; j++) {
      for (const [a1, b1] of wireSegs[i]) {
        for (const [a2, b2] of wireSegs[j]) {
          const vertical = a1[0] === b1[0] && a2[0] === b2[0];
          const horizontal = a1[1] === b1[1] && a2[1] === b2[1];
          if (!vertical && !horizontal) continue;
          const axis = vertical ? 1 : 0;
          const gap = vertical ? Math.abs(a1[0] - a2[0]) : Math.abs(a1[1] - a2[1]);
          const lo1 = Math.min(a1[axis], b1[axis]);
          const hi1 = Math.max(a1[axis], b1[axis]);
          const lo2 = Math.min(a2[axis], b2[axis]);
          const hi2 = Math.max(a2[axis], b2[axis]);
          const overlap = Math.min(hi1, hi2) - Math.max(lo1, lo2);
          if (overlap > 0 && gap > 0 && gap < WIRE_SPACING) {
            say(`arrows ${i} and ${j} run ${gap} apart (min ${WIRE_SPACING})`);
          }
        }
      }
    }
  }

  return problems;
}
