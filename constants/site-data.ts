import type { DiagramName } from "@/components/portfolio/diagram-specs";

/** A big number with its caption, e.g. 181,296 / deploys. */
export type Stat = { value: string; label: string };

/** What fills the right half of a panel: an architecture diagram, or one big figure. */
export type PanelVisual =
  | { kind: "diagram"; name: DiagramName }
  | { kind: "figure"; value: string; caption: string }
  /** The animated point-cloud player (tracking-figure.tsx); `label` is its corner caption. */
  | { kind: "tracking"; label: string; theme?: "dark" | "light" }
  /** The animated Buckets walkthrough (buckets-demo.tsx). */
  | { kind: "bucketsDemo" }
  /** The Fidelity healthcheck story as 4,000 dots (health-grid.tsx). */
  | { kind: "healthGrid" };

/**
 * One panel in a sideways-scrolling rail. Fields render in this order:
 * label, title, intro, stats, body, bullets, project, tags, link.
 */
export type RailPanel = {
  label: string;
  title: string;
  intro: string;
  stats?: Stat[];
  body?: string[];
  bullets?: string[];
  tags?: string[];
  /** The project built during an internship, shown inside that internship's panel. */
  project?: { name: string; intro: string; stats?: Stat[]; bullets?: string[] };
  link?: { href: string; text: string };
  visual: PanelVisual;
};

export const projects: RailPanel[] = [
  {
    label: "Retired",
    title: "Polymarket Incentives Bot",
    intro:
      "Prediction markets pay you just for leaving orders resting on the book. I wanted to see if the whole loop could run itself. It could.",
    stats: [
      { value: "181,296", label: "deploys" },
      { value: "161", label: "days live" },
      { value: "8,775", label: "markets paid" },
    ],
    body: [
      "One FastAPI process held every long-lived component and served them over REST and SSE. State was split by durability: Postgres for run history and the market catalog, SQLite for cache and settings. It all sat on one DigitalOcean droplet.",
    ],
    visual: { kind: "diagram", name: "polymarket" },
  },
  {
    label: "In development",
    title: "Buckets",
    intro:
      "Say the thought, and instead of you deciding where it goes, AI files it and learns from your corrections.",
    body: [
      "Next.js with server actions over a SQLite store. A single model call splits one breath into separate items. Nothing is written until you press Create.",
    ],
    tags: ["TypeScript", "Next.js", "React", "Server Actions", "SQLite", "Anthropic API"],
    visual: { kind: "bucketsDemo" },
  },
];

export const internships: RailPanel[] = [
  {
    label: "Jan – Mar 2027 · San Francisco",
    title: "Abridge",
    intro: "Member of Technical Staff Intern (incoming).",
    link: { href: "https://www.abridge.com/", text: "abridge.com" },
    visual: { kind: "figure", value: "Next.", caption: "San Francisco · January 2027" },
  },
  {
    label: "May – Aug 2026 · New York",
    title: "Genius Sports (Second Spectrum)",
    intro: "Software Engineer Intern, Dragon AI & CV Infrastructure.",
    bullets: [
      "Built competition management across REST, GraphQL, operator UI and permissions.",
      "Ran AI coding agents in parallel across git worktrees.",
    ],
    project: {
      name: "Kazaam",
      intro:
        "The operations and game-lifecycle layer for Dragon, a 25 Hz multi-camera computer vision system. I rebuilt it as sole architect.",
      stats: [
        { value: "85+", label: "competitions" },
        { value: "3.1M", label: "position samples per game" },
      ],
      bullets: [
        "Postgres-backed Graphile Worker replaced in-memory daemons: leases and watchdog recovery prevent duplicate or lost runs.",
        "Releasing leases on shutdown cuts redeploy downtime to near zero.",
        "Closed a silent alert gap in a Temporal pre-run workflow by wiring alerting into Kazaam.",
      ],
    },
    visual: { kind: "tracking", label: "Skeletal tracking · illustration", theme: "light" },
  },
  {
    label: "Jun – Aug 2025 · Durham",
    title: "Fidelity Investments",
    intro: "Software Engineer Intern, Asset Management Database Automation.",
    project: {
      name: "Database Health Platform",
      intro:
        "Health monitoring adopted by all database administrators across Fidelity Asset Management.",
      stats: [
        { value: "20+ min → sec", label: "healthcheck runtime" },
        { value: "4,000+", label: "tables, 30+ schemas" },
      ],
      bullets: [
        "Parallelized SQL with a threaded model that isolates schema failures.",
        "Deployed to Kubernetes through Jenkins, with configurable health rules.",
      ],
    },
    visual: { kind: "healthGrid" },
  },
];

/** The three-up strip in the footer. */
export const now: { label: string; text: string }[] = [
  { label: "Next", text: "Member of Technical Staff Intern, Abridge" },
  { label: "Studying", text: "B.S. Computer Science (AI & ML), Duke" },
  {
    label: "On campus",
    text: "HackDuke Co-Director, Product@Duke Co-President, Brownstone, Club Water Polo",
  },
];
