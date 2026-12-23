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
  intro?: string;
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
    intro:
      "I'm joining as a Member of Technical Staff Intern. Healthcare is a new world for me, and I want to learn how tech actually works inside it.",
    link: { href: "https://www.abridge.com/", text: "abridge.com" },
    visual: { kind: "figure", value: "Next.", caption: "San Francisco · January 2027" },
  },
  {
    label: "May – Aug 2026 · New York",
    title: "Genius Sports (Second Spectrum)",
    body: [
      "Anytime you watch an NFL, NBA or Premier League game, there's a good chance this company is somewhere behind the data. Sports and AI has a ton of potential, and the business goes from ads to data to prediction markets.",
    ],
    link: { href: "https://www.geniussports.com/", text: "geniussports.com" },
    project: {
      name: "Kazaam",
      intro:
        "Dragon is an AI camera system that tracks games live. I rebuilt Kazaam, the platform that runs it, end to end as its sole architect.",
      stats: [
        { value: "85+", label: "competitions" },
        { value: "3.1M", label: "position samples per game" },
      ],
      body: [
        "It picks the games, checks the setup, watches them live and confirms the reports went out. I rebuilt the job system on Postgres so no live game goes unwatched, then added the APIs, GraphQL layer, auth and onboarding around it.",
      ],
    },
    visual: { kind: "tracking", theme: "light" },
  },
  {
    label: "Jun – Aug 2025 · Durham",
    title: "Fidelity Investments",
    body: [
      "Fidelity looks after a huge amount of people's money, so its data has to stay available and safe. Doing SWE in finance turned out to be way more about databases than I expected, like making sure a migration doesn't break anything.",
    ],
    link: { href: "https://www.fidelity.com/", text: "fidelity.com" },
    project: {
      name: "Database Health Platform",
      intro:
        "A web app where database admins run any check on demand and analysts see which databases are healthy before they query. Every DBA in Fidelity Asset Management uses it.",
      stats: [
        { value: "20+ min → sec", label: "healthcheck runtime" },
        { value: "4,000+", label: "tables, 30+ schemas" },
      ],
      body: [
        "Checks used to be one 20+ minute script that ran everything or nothing. I replaced it with a threaded SQL engine over Oracle, Snowflake and AWS, so one bad schema can't block the rest. It ships to Kubernetes through Jenkins.",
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
