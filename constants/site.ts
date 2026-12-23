/** Personal site copy & links — edit here. */
export const site = {
  name: "Kevin Mao",
  /** Short label in the nav */
  navMark: "K.MAO",
  /** The hero name, one entry per line */
  heroTitleLines: ["Kevin", "Mao"],
  /** The two hero columns under the name, left then right. An object in a line becomes a link. */
  heroColumns: [
    {
      paragraphs: [
        [
          "I'm a CS student at ",
          { text: "Duke", href: "https://duke.edu/" },
          ", concentrating in AI & ML.",
        ],
        [
          "I've done software engineering at ",
          { text: "Genius Sports", href: "https://www.geniussports.com/" },
          " and ",
          { text: "Fidelity", href: "https://www.fidelity.com/" },
          ", and I'm heading to ",
          { text: "Abridge", href: "https://www.abridge.com/" },
          " next.",
        ],
      ],
    },
    {
      paragraphs: [
        [
          "I like learning how tech works in different worlds, from finance to sports to, next, healthcare.",
        ],
        [
          "I like owning a system end to end and figuring out how it breaks, especially at scale. I'm interested in working on agents next.",
        ],
      ],
    },
  ],
  heroOutro: "Scroll to see what I've explored so far.",
  /** Search results and link unfurls. */
  metaDescription:
    "CS student at Duke. Internships, projects, and the things I've been building.",
  email: "kvn.mao23@gmail.com",
  github: "https://github.com/kevinmao660",
  linkedin: "https://www.linkedin.com/in/kevin-mao-56bbb320b/",
  /** Footer status line: city · live Eastern time · last updated */
  city: "Durham, NC",
  lastUpdated: "Dec 2026",
} as const;
