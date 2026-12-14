import Link from 'next/link';
import { getNotes, sampleMode } from '../lib/vault';
import { certifications, cpuVisualizer, education, experience, skillGroups, spokenLanguages } from '../lib/portfolio';
import styles from './overview.module.css';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const notes = await getNotes();
  return (
    <div className={styles.overview}>
      <header className={styles.pageHeading}>
        <div>
          <h2>Professional overview</h2>
          <p>Projects, experience and the ideas behind my work.</p>
        </div>
        <Link href="/vault" className={styles.textLink}>Explore the workspace <span aria-hidden="true">&rarr;</span></Link>
      </header>
      <div className={styles.intro}>
        <section className={styles.hero} aria-labelledby="overview-title">
          <p className={styles.label}>Backend software engineer</p>
          <h1 id="overview-title">Hrishikesh Bharti</h1>
          <p className={styles.lead}>
            I am a Java software engineer with over two years at Tata Consultancy Services and a working knowledge of AI and machine learning. I build backend services with Java and Spring Boot, work with SQL and Linux, and automate releases with Jenkins and Docker.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/projects">Explore projects <span aria-hidden="true">&rarr;</span></Link>
            <Link href="/resume">Résumé</Link>
            <a href="https://github.com/hkbharti">GitHub <span aria-hidden="true">&#8599;</span></a>
            <a href="https://linkedin.com/in/rishikesh-bharti">LinkedIn <span aria-hidden="true">&#8599;</span></a>
          </div>
          <address className={styles.contact}>
            <a href="mailto:hrishikesh.bharti.dev@gmail.com">hrishikesh.bharti.dev@gmail.com</a>
            <a href="tel:+917209739906">+91 72097 39906</a>
          </address>
        </section>

        <section className={styles.experience} aria-labelledby="experience-title">
          <h2 id="experience-title" className={styles.label}>Experience</h2>
          {experience.map(({ company, role, dates, location, highlights, awards }) => (
            <article className={styles.job} key={company}>
              <h3>{company}</h3>
              <p className={styles.role}>{role}</p>
              <p>{dates} · {location}</p>
              <ul className={styles.highlights}>
                {highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
              </ul>
              {awards && (
                <>
                  <h4>Awards</h4>
                  <ul className={styles.tags} aria-label="Team awards">
                    {awards.map(award => <li key={award}>{award}</li>)}
                  </ul>
                </>
              )}
            </article>
          ))}
        </section>
      </div>

      <section className={`${styles.experience} ${styles.profileSection}`} aria-labelledby="skills-title">
        <h2 id="skills-title" className={styles.label}>Technical skills</h2>
        <dl className={styles.profileGrid}>
          {skillGroups.map(({ name, items }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className={styles.profileGrid}>
        <section className={styles.experience} aria-labelledby="education-title">
          <h2 id="education-title" className={styles.label}>Education</h2>
          <h3>{education.institution}</h3>
          <p className={styles.role}>{education.degree}</p>
          <p>{education.details}</p>
          <p>{education.coursework}</p>
        </section>
        <section className={styles.experience} aria-labelledby="certifications-title">
          <h2 id="certifications-title" className={styles.label}>Certifications and languages</h2>
          <ul className={styles.highlights}>
            {certifications.map(certification => <li key={certification}>{certification}</li>)}
          </ul>
          <p>Languages spoken · {spokenLanguages.join(' and ')}</p>
        </section>
      </div>

      <section className={styles.feature} aria-labelledby="cpu-title">
        <div>
          <p className={styles.label}>Project</p>
          <h2 id="cpu-title">{cpuVisualizer.name}</h2>
          <p>{cpuVisualizer.summary} It covers FCFS, SJF, SRT, and Round Robin.</p>
          <Link className={styles.textLink} href={cpuVisualizer.href}>View project details <span aria-hidden="true">&rarr;</span></Link>
        </div>
        <div className={styles.projectDetails}>
          <p>{cpuVisualizer.dates}</p>
          <ul className={styles.tags} aria-label="Project technologies">
            {cpuVisualizer.stack.map(item => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </section>

      <section className={styles.vault} aria-labelledby="vault-title">
        <div className={styles.vaultHeader}>
          <div>
            <h2 id="vault-title">From the knowledge vault</h2>
            <p>{sampleMode ? 'Example notes' : 'Latest published notes'}</p>
          </div>
          <Link className={styles.textLink} href="/vault">Browse the vault <span aria-hidden="true">&rarr;</span></Link>
        </div>
        <ul className={styles.notes}>
          {notes === null && <li>Notes are temporarily unavailable.</li>}
          {notes?.length === 0 && <li>No published notes yet.</li>}
          {notes?.slice(0, 3).map(note => (
            <li key={note.slug}>
              <Link href={`/vault/${note.slug}`}>
                <span className={styles.noteTitle}>{note.title}</span>
                <span className={styles.topic}>{note.topic}</span>
                <span className={styles.arrow} aria-hidden="true">&rarr;</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.shortcuts}>
        <Link href="/books">
          <strong>Bookshelf</strong>
          <span>Technical reading and takeaways</span>
        </Link>
        <Link href="/habits">
          <strong>Habits &amp; practice</strong>
          <span>Engineering practice and consistency</span>
        </Link>
      </div>
      <section className={styles.feature} aria-labelledby="featured-title">
        <div>
          <p className={styles.label}>Featured project</p>
          <h2 id="featured-title">Personal knowledge hub</h2>
          <p>A workspace for engineering notes, reading takeaways, and practice logs, with a public portfolio for sharing selected work.</p>
          <Link className={styles.textLink} href="/projects/personal-knowledge-hub">Read the case study <span aria-hidden="true">&rarr;</span></Link>
        </div>
        <div className={styles.projectDetails}>
          <p className={styles.status}>In development</p>
          <ul className={styles.stack} aria-label="Current web and API stack">
            <li><span>Web</span> Next.js</li>
            <li><span>API</span> Spring Boot</li>
          </ul>
        </div>
      </section>

    </div>
  );
}
