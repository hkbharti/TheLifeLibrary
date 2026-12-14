import Link from 'next/link';
import { cpuVisualizer } from '../../lib/portfolio';
import styles from './projects.module.css';

export const metadata = { title: 'Projects | Hrishikesh Bharti' };

export default function Projects() {
  return (
    <div className={styles.projects}>
      <header className={styles.heading}>
        <h1>Engineering projects</h1>
        <p>Explore the problems behind my projects and the decisions that shape how I build them.</p>
      </header>

      <div className={styles.projectGrid}>
        <article className={`card ${styles.featured}`} aria-labelledby="project-title">
          <p className={styles.status}>In development</p>
          <h2 id="project-title">Personal Knowledge Hub</h2>
          <p>
            Engineering notes, book takeaways, and practice logs often end up in different tools.
            This project brings them into one workspace with a public portfolio for sharing selected work.
          </p>
          <ul className={styles.stack} aria-label="Current project stack">
            <li>Next.js</li>
            <li>TypeScript</li>
            <li>Java 21</li>
            <li>Spring Boot</li>
          </ul>
          <div className="actions">
            <Link className="button primary" href="/projects/personal-knowledge-hub">
              Read the case study <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </article>
        <article className="card" aria-labelledby="cpu-title">
          <p className={styles.projectDate}>{cpuVisualizer.dates}</p>
          <h2 id="cpu-title">{cpuVisualizer.name}</h2>
          <p>{cpuVisualizer.summary} It covers FCFS, SJF, SRT, and Round Robin.</p>
          <ul className={styles.stack} aria-label="Project technologies">
            {cpuVisualizer.stack.map(item => <li key={item}>{item}</li>)}
          </ul>
          <div className="actions">
            <Link className="button" href={cpuVisualizer.href}>
              View project details <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
