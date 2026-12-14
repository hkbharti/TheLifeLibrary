import Link from 'next/link';
import { cpuVisualizer } from '../../../lib/portfolio';
import styles from '../projects.module.css';

export const metadata = { title: 'CPU Scheduling Algorithms Visualizer | Hrishikesh Bharti' };

export default function CpuVisualizerPage() {
  return (
    <div className={styles.projects}>
      <header className={styles.heading}>
        <Link className={styles.back} href="/projects"><span aria-hidden="true">&larr;</span> All projects</Link>
        <h1>{cpuVisualizer.name}</h1>
        <p>{cpuVisualizer.dates}</p>
      </header>

      <div className="grid">
        <article className={`card ${styles.caseStudy}`}>
          <section>
            <h2>Project overview</h2>
            <p>{cpuVisualizer.summary} The visualizer helps illustrate how different policies decide which process runs next.</p>
            <ul className={styles.stack} aria-label="Project technologies">
              {cpuVisualizer.stack.map(item => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section>
            <h2>Scheduling algorithms</h2>
            <dl className={styles.algorithms}>
              {cpuVisualizer.algorithms.map(({ name, description }) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </section>
        </article>
      </div>
    </div>
  );
}
