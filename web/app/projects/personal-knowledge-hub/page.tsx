import Link from 'next/link';
import styles from '../projects.module.css';

export const metadata = { title: 'Personal Knowledge Hub | Hrishikesh Bharti' };

export default function KnowledgeHubCaseStudy() {
  return (
    <div className={styles.projects}>
      <header className={styles.heading}>
        <Link className={styles.back} href="/projects"><span aria-hidden="true">&larr;</span> All projects</Link>
        <h1>Personal Knowledge Hub</h1>
        <p>A workspace for technical notes, reading takeaways, and deliberate practice.</p>
      </header>

      <div className="grid">
        <article className={`card ${styles.caseStudy}`} aria-label="Project case study">
          <section>
            <h2>The problem</h2>
            <p>Engineering notes, book takeaways, and practice logs are often scattered. The hub brings them together so related ideas are easier to find and revisit.</p>
          </section>
          <section>
            <h2>Architecture</h2>
            <p>Next.js renders the public portfolio from local sample content. A separate Spring Boot API scaffold exposes a public profile endpoint. The planned integration uses PostgreSQL for entries and progress logs, with a later embedding service for semantic retrieval.</p>
          </section>
          <section>
            <h2>Current milestone</h2>
            <p>The web app includes a responsive portfolio, searchable example notes, reading cards, and a practice chart.</p>
          </section>
          <section>
            <h2>Next milestone</h2>
            <p>Add versioned database migrations, connect the Vault to published notes from the API, then build owner sign-in and publishing.</p>
          </section>
        </article>

        <aside className={`card ${styles.caseStudy}`} aria-label="Architecture and design decisions">
          <section>
            <h2>Planned request flow</h2>
            <ol className={styles.flow}>
              <li>Browser</li>
              <li>Next.js web app</li>
              <li>Spring Boot REST API</li>
              <li>PostgreSQL</li>
            </ol>
          </section>
          <section>
            <h2>Design decisions</h2>
            <ul className={styles.decisions}>
              <li>Organize one Java application by feature.</li>
              <li>Share styles across public pages.</li>
              <li>Version database changes with migrations.</li>
              <li>Give public reads and owner operations separate endpoints.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
