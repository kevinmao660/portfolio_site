/**
 * What each architecture diagram shows: boxes, arrows and what the arrows are
 * called. How text is sized and where labels sit comes from diagram-rules.ts.
 * After editing, run `npm run check:diagrams`; it must print nothing but "ok".
 *
 * Geometry started as the redesign reference's hand-drawn SVGs and was then
 * adjusted until every diagram passes the rules.
 */
import type { DiagramSpec } from "./diagram-rules";

const polymarket: DiagramSpec = {
  width: 760,
  height: 710,
  label:
    "Architecture: a React dashboard talks to a single FastAPI process holding a WebSocket proxy, scanner, clear bot, auto-deploy loop and reward bots, backed by Postgres and SQLite, connected to Polymarket US",
  boxes: [
    { id: "dashboard", x: 190, y: 10, w: 380, h: 52, title: "React Dashboard", sub: "Scanner · Deployers · Arbiter · Earnings · Blacklist" },
    { id: "proxy", x: 56, y: 140, w: 172, h: 72, title: "WS Proxy", sub: "browser-only book relay" },
    { id: "scanner", x: 270, y: 140, w: 150, h: 72, title: "Scanner", sub: "ranks by est $/hr" },
    { id: "clearbot", x: 520, y: 140, w: 195, h: 72, title: "Clear Bot", sub: "account-wide · rests SELLs" },
    { id: "autodeploy", x: 56, y: 270, w: 284, h: 90, title: "Auto-Deploy Loop", sub: "nominate → arbitrate → execute" },
    { id: "bots", x: 500, y: 270, w: 215, h: 90, title: "Reward Bots ×N", sub: "1 resting bid / market" },
    { id: "postgres", x: 40, y: 420, w: 190, h: 60, title: "Postgres", sub: "history + market catalog" },
    { id: "sqlite", x: 240, y: 420, w: 210, h: 60, title: "SQLite", sub: "cache · blacklist · settings" },
    { id: "polymarket", x: 470, y: 640, w: 286, h: 56, title: "Polymarket US (external)", sub: "REST + WS", dashed: true },
  ],
  frames: [{ x: 40, y: 110, w: 690, h: 260, label: "FASTAPI BACKEND — SINGLE PROCESS" }],
  wires: [
    // Top band: dashboard traffic.
    { points: [[142, 140], [142, 36], [190, 36]], label: ["live book ticks (WS)"], side: "left", segment: 0 },
    { points: [[300, 62], [300, 110]], label: ["REST: scan ·", "deploy · configure"], side: "left" },
    { points: [[460, 110], [460, 62]], label: ["SSE: bot +", "deployer streams"], side: "right" },
    // Inside the backend.
    { points: [[300, 212], [300, 270]], label: ["ranked markets"], side: "right" },
    { points: [[340, 292], [500, 292]], label: ["deploy / stop"], side: "below" },
    { points: [[500, 338], [340, 338]], label: ["fill → re-arbitrate"], side: "above" },
    // Storage band.
    { points: [[66, 360], [66, 420]], label: ["run + reward", "history"] },
    { points: [[156, 420], [156, 360]], label: ["calibration", "factors"] },
    { points: [[250, 360], [250, 420]], label: ["scan cache"] },
    { points: [[330, 420], [330, 360]], label: ["blacklist", "filter"] },
    // Exchange band.
    { points: [[545, 360], [545, 640]], label: ["REST: books · orders", "· cancels · sells"], side: "left" },
    { points: [[640, 640], [640, 360]], label: ["WS: live book +", "private orders"] },
    { points: [[752, 640], [752, 176], [715, 176]], label: ["open positions"], side: "left", segment: 0 },
    { points: [[470, 668], [20, 668], [20, 176], [56, 176]], label: ["WS: market", "data → proxy"], side: "above", segment: 0 },
  ],
};

const buckets: DiagramSpec = {
  width: 760,
  height: 560,
  label:
    "How Buckets works: you say it, it splits and files each thought, you fix mistakes and it learns; it also surfaces what is due and proposes bucket changes",
  boxes: [
    { id: "say", x: 24, y: 10, w: 330, h: 64, title: "You say it", ink: true, sub: "one breath, often more than one thought" },
    { id: "split", x: 24, y: 122, w: 330, h: 64, title: "It splits", sub: "only your own words survive the cut" },
    { id: "file", x: 24, y: 234, w: 330, h: 64, title: "It files each one", sub: "a bucket · a type · a deadline if you gave one" },
    { id: "fix", x: 24, y: 346, w: 330, h: 64, title: "You fix what's wrong", sub: "click anything · move it · nothing is final" },
    { id: "learn", x: 24, y: 458, w: 330, h: 64, title: "It learns the move", sub: "your last 8 corrections ride along" },
    { id: "matters", x: 414, y: 122, w: 330, h: 64, title: "It tells you what matters", sub: "due · overdue first · what you'd forget" },
    { id: "reread", x: 414, y: 234, w: 330, h: 64, title: "It re-reads your buckets", sub: "does one want splitting or regrouping?" },
    { id: "propose", x: 414, y: 346, w: 330, h: 64, title: "It proposes a change", sub: "divisions already there, in your words" },
    { id: "create", x: 414, y: 458, w: 330, h: 64, title: "Create, or Not now", sub: "nothing exists until you press Create" },
  ],
  wires: [
    { points: [[189, 74], [189, 122]], label: ["one call"] },
    { points: [[189, 186], [189, 234]], label: ["usually one,", "sometimes three"] },
    { points: [[189, 298], [189, 346]], label: ["when it lands", "somewhere wrong"] },
    { points: [[189, 410], [189, 458]], label: ["the move is written down"] },
    { points: [[24, 490], [8, 490], [8, 266], [24, 266]] },
    { points: [[354, 266], [384, 266], [384, 154], [414, 154]] },
    { points: [[384, 266], [414, 266]] },
    { points: [[579, 298], [579, 346]], label: ["when there's a pattern"] },
    { points: [[579, 410], [579, 458]], label: ["one card at a time"] },
  ],
  notes: [
    { x: 579, y: 546, text: "a no never comes back", anchor: "middle" },
    { x: 189, y: 546, text: "next sort follows you", anchor: "middle" },
  ],
};

export const diagramSpecs = { polymarket, buckets } as const;

export type DiagramName = keyof typeof diagramSpecs;
