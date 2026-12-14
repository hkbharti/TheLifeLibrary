import Link from 'next/link';
import { certifications, cpuVisualizer, education, experience, skillGroups, spokenLanguages } from '../../lib/portfolio';
import styles from './resume.module.css';

export const metadata = { title: 'Résumé | Hrishikesh Bharti' };

export default function ResumePage() {
  return (
    <article className={styles.resume}>
      <header className={`card ${styles.header}`}>
        <div>
          <p className="eyebrow">Résumé</p>
          <h1>Hrishikesh Bharti</h1>
          <p>Java Software Engineer · Spring Boot, REST APIs, and CI/CD</p>
          <address className={styles.contact}>
            <a href="mailto:hrishikesh.bharti.dev@gmail.com">Email</a>
            <a href="tel:+917209739906">Phone</a>
            <a href="https://www.linkedin.com/in/rishikesh-bharti">LinkedIn</a>
            <a href="https://github.com/hkbharti">GitHub</a>
          </address>
        </div>
        <a className="button primary" href="/hrishikesh-bharti-resume.pdf" download="Hrishikesh-Bharti-Resume.pdf">
          Download résumé (PDF)
        </a>
      </header>

      <section className="card" aria-labelledby="resume-experience">
        <h2 id="resume-experience">Experience</h2>
        {experience.map(({ company, role, dates, location, highlights, awards }) => (
          <div className={styles.entry} key={company}>
            <h3>{role} · {company}</h3>
            <p>{dates} · {location}</p>
            <ul>
              {highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
              {awards?.map(award => <li key={award}>Team award · {award}</li>)}
            </ul>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="resume-skills">
        <h2 id="resume-skills">Technical skills</h2>
        <dl className={styles.skills}>
          {skillGroups.map(({ name, items }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card" aria-labelledby="resume-project">
        <h2 id="resume-project">Project</h2>
        <h3><Link href={cpuVisualizer.href}>{cpuVisualizer.name}</Link></h3>
        <p>{cpuVisualizer.dates} · {cpuVisualizer.stack.join(', ')}</p>
        <p>{cpuVisualizer.summary} It covers FCFS, SJF, SRT, and Round Robin.</p>
      </section>

      <div className={styles.columns}>
        <section className="card" aria-labelledby="resume-education">
          <h2 id="resume-education">Education</h2>
          <h3>{education.institution}</h3>
          <p>{education.degree}</p>
          <p>{education.details}</p>
          <p>{education.coursework}</p>
        </section>
        <section className="card" aria-labelledby="resume-certifications">
          <h2 id="resume-certifications">Certifications and languages</h2>
          <ul>{certifications.map(certification => <li key={certification}>{certification}</li>)}</ul>
          <p>Languages spoken · {spokenLanguages.join(' and ')}</p>
        </section>
      </div>
    </article>
  );
}
