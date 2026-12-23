import type { CSSProperties } from "react";
import { internships, now, projects, type RailPanel, type Stat } from "@/constants/site-data";
import { site } from "@/constants/site";
import { Diagram, DiagramDefs } from "./diagram";
import { EasternClock } from "./eastern-clock";
import { Rail } from "./rail";
import { ScrambleLink } from "./scramble-link";
import { BucketsDemo } from "./buckets-demo";
import { HealthGrid } from "./health-grid";
import { TrackingFigure } from "./tracking-figure";
import { TypedIntro } from "./typed-intro";
import styles from "./portfolio.module.css";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function ContactLinks({ emailText }: { emailText: string }) {
  return (
    <div className={styles.links}>
      <a className={styles.btn} href={`mailto:${site.email}`}>
        {emailText}
      </a>
      <a className={styles.btn} href={site.github} {...external}>
        GitHub
      </a>
      <a className={styles.btn} href={site.linkedin} {...external}>
        LinkedIn
      </a>
    </div>
  );
}

function Stats({ stats }: { stats: Stat[] }) {
  return (
    <div className={styles.stats}>
      {stats.map((s) => (
        <div key={s.label}>
          <strong>{s.value}</strong>
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}

function Panel({ panel }: { panel: RailPanel }) {
  const { visual, project } = panel;
  return (
    <article className={styles.panel}>
      <div className={styles.txt}>
        <span className={styles.label}>{panel.label}</span>
        <h3 className={styles.h3}>{panel.title}</h3>
        {panel.intro ? <p>{panel.intro}</p> : null}
        {panel.stats ? <Stats stats={panel.stats} /> : null}
        {panel.body?.map((p) => <p key={p}>{p}</p>)}
        {project ? (
          <div className={styles.project}>
            <span className={styles.label}>Project</span>
            <h4 className={styles.h4}>{project.name}</h4>
            <p>{project.intro}</p>
            {project.stats ? <Stats stats={project.stats} /> : null}
            {project.body?.map((p) => <p key={p}>{p}</p>)}
          </div>
        ) : null}
        {panel.tags ? (
          <div className={styles.tags}>
            {panel.tags.map((t) => (
              <i key={t}>{t}</i>
            ))}
          </div>
        ) : null}
        {panel.link ? (
          <a className={styles.btn} href={panel.link.href} {...external}>
            {panel.link.text}
          </a>
        ) : null}
      </div>
      <figure
        className={`${styles.viz} ${visual.kind === "diagram" ? "" : styles.vizFigure} ${
          visual.kind === "tracking" || visual.kind === "bucketsDemo" || visual.kind === "healthGrid"
            ? styles.vizTracking
            : ""
        }`}
      >
        {visual.kind === "diagram" ? (
          <Diagram name={visual.name} />
        ) : visual.kind === "bucketsDemo" ? (
          <BucketsDemo />
        ) : visual.kind === "healthGrid" ? (
          <HealthGrid />
        ) : visual.kind === "tracking" ? (
          <TrackingFigure theme={visual.theme} />
        ) : (
          <div className={styles.next}>
            <strong style={{ "--chars": Array.from(visual.value).length } as CSSProperties}>
              {visual.value}
            </strong>
            <span>{visual.caption}</span>
          </div>
        )}
      </figure>
    </article>
  );
}

export function Portfolio() {
  return (
    <div className={styles.page}>
      {/* Without JS the intro would never type out, so show it as-is. */}
      <noscript>
        <style>{`.${styles.ghost}{visibility:visible!important}`}</style>
      </noscript>

      <nav className={styles.nav} aria-label="Sections">
        <div className={styles.wrap}>
          <b className={styles.mark}>{site.navMark}</b>
          <div className={styles.navLinks}>
            <ScrambleLink href="#internships" text="Internships" />
            <ScrambleLink href="#projects" text="Projects" />
            <ScrambleLink href="#contact" text="Contact" />
          </div>
        </div>
      </nav>

      <main>
        <div className={styles.wrap}>
          <header className={styles.hero}>
            <TypedIntro titleLines={[...site.heroTitleLines]} />
            <div className={styles.columns}>
              {site.heroColumns.map((column, c) => (
                <div key={c}>
                  {column.paragraphs.map((parts, i) => (
                    <p key={i}>
                      {parts.map((part) =>
                        typeof part === "string" ? (
                          part
                        ) : (
                          <a key={part.href} href={part.href} {...external}>
                            {part.text}
                          </a>
                        ),
                      )}
                    </p>
                  ))}
                </div>
              ))}
            </div>
            <p className={styles.outro}>{site.heroOutro}</p>
            <ContactLinks emailText="Email" />
          </header>
        </div>

        <Rail id="internships" title="Internships">
          {internships.map((p) => (
            <Panel key={p.title} panel={p} />
          ))}
        </Rail>

        <Rail id="projects" title="Projects">
          {projects.map((p) => (
            <Panel key={p.title} panel={p} />
          ))}
        </Rail>
      </main>

      <DiagramDefs />

      <footer className={styles.footer} id="contact">
        <div className={styles.wrap}>
          <h2 className={styles.h2}>Say hello.</h2>
          <ContactLinks emailText={site.email} />

          <div className={styles.now}>
            {now.map((item) => (
              <div key={item.label}>
                <small className={styles.label}>{item.label}</small>
                {item.text}
              </div>
            ))}
          </div>

          <p className={styles.status}>
            {site.city} · <EasternClock /> ET · Last updated {site.lastUpdated}
          </p>
        </div>
      </footer>
    </div>
  );
}
