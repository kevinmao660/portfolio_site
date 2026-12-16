/**
 * The body behind TrackingFigure: a jointed skeleton, an anatomical surface
 * sampled into a few thousand points, and a looping kick. Pure maths, no DOM.
 *
 * Units are metres, y up, the player faces +z. Everything here is original and
 * procedural: proportions from ordinary adult anatomy, motion hand-keyed.
 */

export type V3 = [number, number, number];
type M3 = number[]; // row-major 3×3

// ---------- linear algebra ----------

const rad = (deg: number) => (deg * Math.PI) / 180;
const mul = (a: M3, b: M3): M3 => {
  const r = new Array(9).fill(0);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
};
const apply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const rotX = (a: number): M3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a: number): M3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => scale(a, 1 / (len(a) || 1));
/** Component of v perpendicular to unit d. */
const perp = (v: V3, d: V3): V3 => sub(v, scale(d, dot(v, d)));

// ---------- skeleton ----------

export const JOINTS: { name: string; parent: number; offset: V3 }[] = [
  { name: "pelvis", parent: -1, offset: [0, 1.0, 0] },
  { name: "spine", parent: 0, offset: [0, 0.15, -0.01] },
  { name: "chest", parent: 1, offset: [0, 0.2, 0.01] },
  { name: "neck", parent: 2, offset: [0, 0.2, -0.015] },
  { name: "head", parent: 3, offset: [0, 0.09, 0.015] },
  { name: "shoulderL", parent: 2, offset: [0.18, 0.15, -0.01] },
  { name: "elbowL", parent: 5, offset: [0, -0.29, 0] },
  { name: "wristL", parent: 6, offset: [0, -0.25, 0] },
  { name: "shoulderR", parent: 2, offset: [-0.18, 0.15, -0.01] },
  { name: "elbowR", parent: 8, offset: [0, -0.29, 0] },
  { name: "wristR", parent: 9, offset: [0, -0.25, 0] },
  { name: "hipL", parent: 0, offset: [0.095, -0.07, 0] },
  { name: "kneeL", parent: 11, offset: [0, -0.44, 0.01] },
  { name: "ankleL", parent: 12, offset: [0, -0.42, -0.02] },
  { name: "hipR", parent: 0, offset: [-0.095, -0.07, 0] },
  { name: "kneeR", parent: 14, offset: [0, -0.44, 0.01] },
  { name: "ankleR", parent: 15, offset: [0, -0.42, -0.02] },
];
export const J = Object.fromEntries(JOINTS.map((j, i) => [j.name, i])) as Record<string, number>;

/** Bones drawn as the skeleton overlay. */
export const BONES: [string, string][] = [
  ["pelvis", "spine"], ["spine", "chest"], ["chest", "neck"], ["neck", "head"],
  ["chest", "shoulderL"], ["shoulderL", "elbowL"], ["elbowL", "wristL"],
  ["chest", "shoulderR"], ["shoulderR", "elbowR"], ["elbowR", "wristR"],
  ["pelvis", "hipL"], ["hipL", "kneeL"], ["kneeL", "ankleL"],
  ["pelvis", "hipR"], ["hipR", "kneeR"], ["kneeR", "ankleR"],
];

// ---------- motion ----------

/** Per-joint [x, y, z] rotation in degrees. x flexes (negative swings a limb forward), z spreads. */
type Pose = Partial<Record<string, V3>>;

/*
 * One kick, keyed at six moments. Interpolated with a cyclic Catmull–Rom spline,
 * so the body never stops between keys.
 */
const KEYS: { t: number; pose: Pose }[] = [
  {
    t: 0, // ready: weight settling onto the planting foot
    pose: {
      pelvis: [4, 6, 0], spine: [2, 0, 0], chest: [4, -4, 0], neck: [6, 0, 0],
      shoulderL: [6, 0, 18], elbowL: [-28, 0, 0], wristL: [0, 0, 6],
      shoulderR: [-8, 0, -18], elbowR: [-26, 0, 0], wristR: [0, 0, -6],
      hipL: [-8, 0, 3], kneeL: [16, 0, 0], ankleL: [-6, 0, 0],
      hipR: [6, 0, -3], kneeR: [22, 0, 0], ankleR: [4, 0, 0],
    },
  },
  {
    t: 0.22, // backswing: hips open, kicking leg cocked, arms counter
    pose: {
      pelvis: [8, 20, -3], spine: [4, -6, 0], chest: [6, -12, 2], neck: [4, -4, 0],
      shoulderL: [-32, 0, 46], elbowL: [-38, 0, 0], wristL: [0, 0, 10],
      shoulderR: [34, 0, -36], elbowR: [-34, 0, 0], wristR: [10, 0, -8],
      hipL: [-14, 0, 5], kneeL: [30, 0, 0], ankleL: [-12, 0, 0],
      hipR: [44, 0, -6], kneeR: [98, 0, 0], ankleR: [42, 0, 0],
    },
  },
  {
    t: 0.36, // strike: hips whip through, shin snaps
    pose: {
      pelvis: [-2, -6, 2], spine: [-2, 4, 0], chest: [-2, 10, -2], neck: [14, 2, 0],
      shoulderL: [-12, 0, 58], elbowL: [-24, 0, 0], wristL: [0, 0, 12],
      shoulderR: [48, 0, -30], elbowR: [-22, 0, 0], wristR: [6, 0, -10],
      hipL: [-8, 0, 4], kneeL: [20, 0, 0], ankleL: [-8, 0, 0],
      hipR: [-42, 0, -2], kneeR: [30, 0, 0], ankleR: [32, 0, 0],
    },
  },
  {
    t: 0.48, // follow-through: leg high, body leaning back for balance
    pose: {
      pelvis: [-16, -16, 4], spine: [-4, 6, 0], chest: [-6, 12, -2], neck: [20, 4, 0],
      shoulderL: [-6, 0, 66], elbowL: [-20, 0, 0], wristL: [0, 0, 16],
      shoulderR: [62, 0, -34], elbowR: [-22, 0, 0], wristR: [14, 0, -12],
      hipL: [0, 0, 5], kneeL: [14, 0, 0], ankleL: [-4, 0, 0],
      hipR: [-92, 0, 2], kneeR: [8, 0, 0], ankleR: [20, 0, 0],
    },
  },
  {
    t: 0.63, // the leg drops back down
    pose: {
      pelvis: [-6, -8, 2], spine: [-2, 4, 0], chest: [-2, 6, -1], neck: [12, 2, 0],
      shoulderL: [-6, 0, 50], elbowL: [-28, 0, 0], wristL: [0, 0, 10],
      shoulderR: [34, 0, -28], elbowR: [-30, 0, 0], wristR: [8, 0, -8],
      hipL: [-6, 0, 4], kneeL: [22, 0, 0], ankleL: [-6, 0, 0],
      hipR: [-46, 0, -2], kneeR: [54, 0, 0], ankleR: [12, 0, 0],
    },
  },
  {
    t: 0.8, // landing: absorbing through both knees
    pose: {
      pelvis: [8, 4, 0], spine: [3, 0, 0], chest: [6, -2, 0], neck: [4, 0, 0],
      shoulderL: [2, 0, 30], elbowL: [-32, 0, 0], wristL: [0, 0, 8],
      shoulderR: [-2, 0, -28], elbowR: [-30, 0, 0], wristR: [0, 0, -8],
      hipL: [-12, 0, 3], kneeL: [28, 0, 0], ankleL: [-12, 0, 0],
      hipR: [-16, 0, -3], kneeR: [34, 0, 0], ankleR: [-6, 0, 0],
    },
  },
];

/**
 * Overlapping action: limbs further from the body trail the joints that drive
 * them, so a swing travels down the arm like a whip instead of moving rigidly.
 */
const LAG: Record<string, number> = {
  chest: 0.01, neck: 0.02,
  elbowL: 0.025, elbowR: 0.025, wristL: 0.05, wristR: 0.05,
  kneeR: 0.015, ankleR: 0.03,
};

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function angleAt(name: string, phase: number): V3 {
  const n = KEYS.length;
  const p = (((phase - (LAG[name] ?? 0)) % 1) + 1) % 1;
  let i = n - 1;
  while (i > 0 && KEYS[i].t > p) i--;
  const t0 = KEYS[i].t;
  const t1 = i + 1 < n ? KEYS[i + 1].t : 1;
  const k = (p - t0) / (t1 - t0);
  const at = (j: number) => KEYS[((j % n) + n) % n].pose[name] ?? [0, 0, 0];
  const a = at(i - 1);
  const b = at(i);
  const c = at(i + 1);
  const d = at(i + 2);
  return [0, 1, 2].map((ax) => catmull(a[ax], b[ax], c[ax], d[ax], k)) as unknown as V3;
}

export type Solved = { pos: V3[]; rot: M3[] };

/** Forward kinematics from a per-joint angle source, with a faint sway and breathing. */
function solveWith(angle: (name: string) => V3, elapsed: number): Solved {
  const pos: V3[] = [];
  const rot: M3[] = [];
  JOINTS.forEach((j, i) => {
    const [kx, ay, kz] = angle(j.name);
    // A faint, never-repeating sway so the body is never perfectly still.
    const sway = Math.sin(elapsed * 1.3 + i * 1.7) * 0.8 + Math.sin(elapsed * 0.7 + i) * 0.6;
    const breath = j.name === "chest" ? Math.sin(elapsed * 1.6) * 1.2 : 0;
    const ax = kx + sway + breath;
    const az = kz + sway * 0.4;
    const local = mul(mul(rotY(rad(ay)), rotZ(rad(az))), rotX(rad(ax)));
    if (j.parent < 0) {
      pos[i] = j.offset;
      rot[i] = local;
    } else {
      pos[i] = add(pos[j.parent], apply(rot[j.parent], j.offset));
      rot[i] = mul(rot[j.parent], local);
    }
  });
  return { pos, rot };
}

/** A moment of the kick loop, with the planting foot on the ground. */
export function solveAt(phase: number, elapsed: number): Solved {
  const solved = solveWith((name) => angleAt(name, phase), elapsed);
  // Plant the left foot: shift the whole body so its sole sits on y = 0.
  const sole = solved.pos[J.ankleL][1] - 0.075;
  for (const p of solved.pos) p[1] -= sole;
  return solved;
}

/*
 * A bicycle kick at the moment of contact: body horizontal in mid-air with its
 * back to the ground, the kicking leg straight up overhead, the other leg folded
 * down in the scissor, arms flung wide to brace the landing, chin tucked so the
 * eyes stay on the ball.
 */
const BICYCLE: Pose = {
  pelvis: [-98, 8, 6], spine: [-6, 0, 0], chest: [-10, -4, 0], neck: [-34, 0, 0],
  shoulderL: [34, 0, 84], elbowL: [-24, 0, 0], wristL: [0, 0, 12],
  shoulderR: [28, 0, -78], elbowR: [-30, 0, 0], wristR: [0, 0, -12],
  hipR: [-92, 0, -4], kneeR: [4, 0, 0], ankleR: [34, 0, 0],
  hipL: [26, 0, 6], kneeL: [92, 0, 0], ankleL: [20, 0, 0],
};
/** How high the hips hang in the air. */
const BICYCLE_HIP_Y = 1.12;

/** The bicycle kick, floating at the top of its arc. */
export function solveBicycle(elapsed: number): Solved {
  const solved = solveWith((name) => BICYCLE[name] ?? [0, 0, 0], elapsed);
  // Hang time: the hips drift a few centimetres, as if at the top of the jump.
  const lift = BICYCLE_HIP_Y + Math.sin(elapsed * 0.9) * 0.025 - solved.pos[J.pelvis][1];
  for (const p of solved.pos) p[1] += lift;
  return solved;
}

/** Where the kicking foot meets the ball: the instep, just above the toes. */
export function kickPoint(solved: Solved): V3 {
  const i = J.ankleR;
  return add(solved.pos[i], apply(solved.rot[i], [0, -0.02, 0.15]));
}

// ---------- anatomy ----------

/** A point on the body, expressed in a joint's frame. */
type Anchor = [string, V3?];

/**
 * One piece of the body surface: a tube from anchor a to anchor b whose cross
 * section is an ellipse. The profile gives, at positions t along the tube,
 * [half-width side to side, half-depth front to back, forward shift of centre].
 * "ball" pieces are spheres (or squashed spheres) centred on an anchor.
 */
type Piece =
  | { a: Anchor; b: Anchor; frame: string; profile: [number, number, number, number][] }
  | { ball: Anchor; frame: string; r: number; squash?: V3 };

const limbPieces = (side: "L" | "R"): Piece[] => {
  const s = side === "L" ? 1 : -1;
  const j = (n: string) => `${n}${side}`;
  const finger = (x: number, len: number, curl: number): Piece => ({
    a: [j("wrist"), [x * s, -0.085, 0.004]],
    b: [j("wrist"), [x * 1.15 * s, -0.085 - len, 0.004 + curl]],
    frame: j("wrist"),
    profile: [[0, 0.009, 0.008, 0], [1, 0.007, 0.006, 0]],
  });
  return [
    // Deltoid cap, closing the shoulder seam.
    { ball: [j("shoulder"), [0.012 * s, -0.01, 0]], frame: j("shoulder"), r: 0.062, squash: [1, 1.05, 1.1] },
    // Upper arm: deltoid into biceps/triceps, narrowing to the elbow.
    {
      a: [j("shoulder")], b: [j("elbow")], frame: j("shoulder"),
      profile: [[0, 0.056, 0.058, 0], [0.18, 0.052, 0.056, 0.002], [0.5, 0.045, 0.05, 0.006], [0.85, 0.04, 0.04, 0.002], [1, 0.038, 0.036, 0]],
    },
    { ball: [j("elbow")], frame: j("elbow"), r: 0.037 },
    // Forearm: full near the elbow, flat and narrow at the wrist.
    {
      a: [j("elbow")], b: [j("wrist")], frame: j("elbow"),
      profile: [[0, 0.04, 0.038, 0], [0.25, 0.044, 0.04, 0.003], [0.7, 0.034, 0.028, 0], [1, 0.028, 0.019, 0]],
    },
    // Palm, then four fingers and a thumb.
    {
      a: [j("wrist")], b: [j("wrist"), [0.006 * s, -0.09, 0.004]], frame: j("wrist"),
      profile: [[0, 0.026, 0.017, 0], [0.5, 0.039, 0.015, 0], [1, 0.037, 0.012, 0]],
    },
    finger(-0.024, 0.07, 0.012),
    finger(-0.008, 0.08, 0.014),
    finger(0.008, 0.076, 0.012),
    finger(0.022, 0.062, 0.01),
    {
      a: [j("wrist"), [0.026 * s, -0.035, 0.014]], b: [j("wrist"), [0.05 * s, -0.085, 0.03]], frame: j("wrist"),
      profile: [[0, 0.011, 0.01, 0], [1, 0.008, 0.007, 0]],
    },
    // Glute, rounding the back of the hip.
    { ball: [j("hip"), [0.01 * s, 0.01, -0.045]], frame: j("hip"), r: 0.085, squash: [1, 1.05, 0.85] },
    // Thigh: full at the hip, quads forward, tapering into the knee.
    {
      a: [j("hip")], b: [j("knee")], frame: j("hip"),
      profile: [[0, 0.088, 0.09, 0], [0.3, 0.08, 0.084, 0.012], [0.7, 0.064, 0.066, 0.008], [1, 0.05, 0.05, 0]],
    },
    { ball: [j("knee"), [0, 0, 0.008]], frame: j("knee"), r: 0.05 },
    // Shin: calf bulging behind the upper third, slim at the ankle.
    {
      a: [j("knee")], b: [j("ankle")], frame: j("knee"),
      profile: [[0, 0.048, 0.048, 0], [0.3, 0.05, 0.06, -0.016], [0.65, 0.038, 0.042, -0.008], [1, 0.027, 0.028, 0]],
    },
    { ball: [j("ankle")], frame: j("ankle"), r: 0.032, squash: [1, 1, 1.2] },
    // Foot: heel to toe, flattening toward the toes.
    {
      a: [j("ankle"), [0, -0.045, -0.055]], b: [j("ankle"), [0.006 * s, -0.06, 0.2]], frame: j("ankle"),
      profile: [[0, 0.032, 0.034, 0], [0.35, 0.04, 0.032, 0.004], [0.75, 0.044, 0.02, -0.004], [1, 0.036, 0.012, -0.006]],
    },
  ];
};

const PIECES: Piece[] = [
  // Pelvis to waist: wide at the hips, narrowing.
  {
    a: ["pelvis", [0, -0.09, 0]], b: ["spine"], frame: "pelvis",
    profile: [[0, 0.15, 0.1, -0.005], [0.45, 0.165, 0.11, -0.008], [1, 0.135, 0.095, 0]],
  },
  // Waist to ribs: the V starts.
  {
    a: ["spine"], b: ["chest"], frame: "spine",
    profile: [[0, 0.135, 0.095, 0], [0.5, 0.15, 0.105, 0.008], [1, 0.165, 0.112, 0.016]],
  },
  // Ribcage to shoulders: chest forward, tapering into the neck.
  {
    a: ["chest"], b: ["neck"], frame: "chest",
    profile: [[0, 0.165, 0.112, 0.016], [0.35, 0.18, 0.115, 0.02], [0.7, 0.16, 0.098, 0.008], [0.9, 0.1, 0.07, 0], [1, 0.06, 0.055, 0]],
  },
  // Neck.
  {
    a: ["neck"], b: ["head", [0, -0.02, 0]], frame: "neck",
    profile: [[0, 0.058, 0.058, 0], [1, 0.052, 0.054, 0.004]],
  },
  // Head: an egg, a little longer front to back, jaw tucked under.
  { ball: ["head", [0, 0.065, 0.012]], frame: "head", r: 0.098, squash: [0.92, 1.16, 1.06] },
  { ball: ["head", [0, 0.005, 0.045]], frame: "head", r: 0.052, squash: [1, 0.8, 0.9] },
  ...limbPieces("L"),
  ...limbPieces("R"),
];

const SPACING = 0.0155;

/** Surface samples: for each point, its piece, position along it, angle, and cross-section. */
function buildSurface() {
  const piece: number[] = [];
  const along: number[] = [];
  const angle: number[] = [];
  const halfW: number[] = [];
  const halfD: number[] = [];
  const shift: number[] = [];
  const ring: number[] = [];
  let ringId = 0;
  const rest = solveAt(0, 0);
  const anchor = (a: Anchor) => {
    const i = J[a[0]];
    return add(rest.pos[i], apply(rest.rot[i], a[1] ?? [0, 0, 0]));
  };
  // Small fixed jitter so the mesh reads as scanned, not printed.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  PIECES.forEach((pc, pi) => {
    let length: number;
    let section: (t: number) => [number, number, number];
    if ("ball" in pc) {
      const sq = pc.squash ?? [1, 1, 1];
      length = 2 * pc.r * sq[1];
      section = (t) => {
        const k = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
        return [pc.r * sq[0] * k, pc.r * sq[2] * k, 0];
      };
    } else {
      length = len(sub(anchor(pc.b), anchor(pc.a)));
      const prof = pc.profile;
      section = (t) => {
        let i = 0;
        while (i < prof.length - 2 && t > prof[i + 1][0]) i++;
        const [ta, wa, da, oa] = prof[i];
        const [tb, wb, db, ob] = prof[i + 1];
        const k = tb > ta ? (t - ta) / (tb - ta) : 0;
        const e = k * k * (3 - 2 * k);
        return [wa + (wb - wa) * e, da + (db - da) * e, oa + (ob - oa) * e];
      };
    }
    const rings = Math.max(3, Math.round(length / SPACING));
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const [w, d, o] = section(t);
      if (w < 0.004) continue;
      const perimeter = Math.PI * (3 * (w + d) - Math.sqrt((3 * w + d) * (w + 3 * d)));
      const count = Math.max(6, Math.round(perimeter / SPACING));
      const stagger = r % 2 ? 0.5 : 0;
      for (let k = 0; k < count; k++) {
        const jitter = 1 + (rand() - 0.5) * 0.04;
        piece.push(pi);
        along.push(t);
        angle.push(((k + stagger) / count) * Math.PI * 2);
        halfW.push(w * jitter);
        halfD.push(d * jitter);
        shift.push(o);
        ring.push(ringId);
      }
      ringId++;
    }
  });
  return {
    piece: Int16Array.from(piece),
    along: Float32Array.from(along),
    angle: Float32Array.from(angle),
    halfW: Float32Array.from(halfW),
    halfD: Float32Array.from(halfD),
    shift: Float32Array.from(shift),
    ring: Int32Array.from(ring),
  };
}

export const SURFACE = buildSurface();
export const N = SURFACE.piece.length;
/** Pieces too small or round for contour lines to read as anything but noise. */
export const NO_CONTOUR = PIECES.map((p) => "ball" in p || ("a" in p && p.profile[0][1] < 0.015));

/** World positions of every surface point for a solved pose, written into `out` as xyz triples. */
export function skin(solved: Solved, out: Float32Array) {
  const at = (a: Anchor) => {
    const i = J[a[0]];
    return add(solved.pos[i], apply(solved.rot[i], a[1] ?? [0, 0, 0]));
  };
  const frames = PIECES.map((pc) => {
    const m = solved.rot[J[pc.frame]];
    const wx: V3 = [m[0], m[3], m[6]];
    const wy: V3 = [m[1], m[4], m[7]];
    const wz: V3 = [m[2], m[5], m[8]];
    let start: V3;
    let dir: V3;
    let length: number;
    if ("ball" in pc) {
      const sq = pc.squash ?? [1, 1, 1];
      const c = at(pc.ball);
      dir = wy;
      length = 2 * pc.r * sq[1];
      start = sub(c, scale(dir, length / 2));
    } else {
      start = at(pc.a);
      const v = sub(at(pc.b), start);
      length = len(v);
      dir = scale(v, 1 / (length || 1));
    }
    // Side-to-side axis from the joint's x; front axis perpendicular, facing the joint's front.
    let u = perp(wx, dir);
    if (len(u) < 0.2) u = perp(wy, dir);
    u = norm(u);
    let f = cross(dir, u);
    const front = len(perp(wz, dir)) > 0.3 ? wz : wy;
    if (dot(f, front) < 0) f = scale(f, -1);
    return { start, dir, u, f, length };
  });
  for (let i = 0; i < N; i++) {
    const fr = frames[SURFACE.piece[i]];
    const along = SURFACE.along[i] * fr.length;
    const c = Math.cos(SURFACE.angle[i]) * SURFACE.halfW[i];
    const s = Math.sin(SURFACE.angle[i]) * SURFACE.halfD[i] + SURFACE.shift[i];
    out[i * 3] = fr.start[0] + fr.dir[0] * along + fr.u[0] * c + fr.f[0] * s;
    out[i * 3 + 1] = fr.start[1] + fr.dir[1] * along + fr.u[1] * c + fr.f[1] * s;
    out[i * 3 + 2] = fr.start[2] + fr.dir[2] * along + fr.u[2] * c + fr.f[2] * s;
  }
}
