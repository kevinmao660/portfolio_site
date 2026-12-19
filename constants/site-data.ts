import type { DiagramName } from "@/components/portfolio/diagram-specs";

/** A big number with its caption, e.g. 181,296 / deploys. */
export type Stat = { value: string; label: string };

/** What fills the right half of a panel: an architecture diagram, or one big figure. */
export type PanelVisual =
  | { kind: "diagram"; name: DiagramName }
  | { kind: "figure"; value: string; caption: string }
  /** The animated point-cloud player (tracking-figure.tsx). */
  | { kind: "tracking"; theme?: "dark" | "light" }
  /** The animated Buckets walkthrough (buckets-demo.tsx). */
  | { kind: "bucketsDemo" }
  /** The Fidelity healthcheck story as 4,000 dots (health-grid.tsx). */
  | { kind: "healthGrid" };

/**
 * One panel in a sideways-scrolling rail. Fields render in this order:
 * label, title, intro, stats, body, project, tags, link.
 */
export type RailPanel = {
  label: string;
  title: string;
  intro: string;
  stats?: Stat[];
  body?: string[];
  tags?: string[];
  /** The project built during an internship, shown inside that internship's panel. */
  project?: { name: string; intro: string; stats?: Stat[]; body?: string[] };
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
      { value: "181,296", label: "capital deployments" },
      { value: "161", label: "days live" },
      { value: "8,775", label: "markets paid" },
    ],
    body: [
      "A scanner ranked every market by what it should pay per hour. A loop picked the best ones, put one resting bid in each, and re-decided where capital should go every time a bid filled. I built the whole thing as one FastAPI process on a single DigitalOcean droplet, and it ran without me.",
      "Competition got a lot fiercer and rewards dropped, which is why I stopped running it. Still one of the most fun things I've built, and I learned a ton coding it up.",
    ],
    visual: { kind: "diagram", name: "polymarket" },
  },
  {
    label: "In development",
    title: "Buckets",
    intro:
      "A problem I run into constantly: to-dos and random thoughts end up scattered across notes apps, docs and my head. I want them all in one place, already organized.",
    body: [
      "So you just say the thought. One model call splits it into separate items and files each one. When it gets one wrong, you move it, and your last few corrections ride along on every sort after that. Nothing is saved until you press Create.",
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
    body: [
      "I think sports and AI has a ton of potential, and it's pretty clearly going to be big. The business has way more parts than I expected, from ads to automating the data side.",
      "Dragon tracks live NBA, Premier League and Champions League games. My job was keeping it running, and it got me way more into AI infra, down to token usage.",
    ],
    project: {
      name: "Kazaam",
      intro: "Dragon's operations layer, which I rebuilt as sole architect.",
      stats: [
        { value: "85+", label: "competitions" },
        { value: "3.1M", label: "position samples per game" },
      ],
      body: [
        "Runs used to live in memory, so a crash could lose one or start it twice. I moved them onto a Postgres-backed queue: nothing lost or doubled, and redeploys barely cause downtime.",
      ],
    },
    visual: { kind: "tracking", theme: "light" },
  },
  {
    label: "Jun – Aug 2025 · Durham",
    title: "Fidelity Investments",
    intro: "Software Engineer Intern, Asset Management Database Automation.",
    body: [
      "My first time in a professional setting. Doing SWE in a bank turned out to be way more about databases than I expected: keeping data always available, safe and stable, and making sure migrations stay chill instead of knocking something over.",
    ],
    project: {
      name: "Database Health Platform",
      intro: "Every database administrator in Fidelity Asset Management uses it.",
      stats: [
        { value: "20+ min → sec", label: "healthcheck runtime" },
        { value: "4,000+", label: "tables, 30+ schemas" },
      ],
      body: [
        "Health checks used to be huge Python scripts that ran over everything. I replaced them with targeted checks running in parallel threads, so one bad schema can't stall the rest. They ship to Kubernetes through Jenkins with configurable health rules.",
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
