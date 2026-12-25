'use client';

import { useRef } from 'react';
import { Copy, Download, Printer, X } from 'lucide-react';
import { useHub } from '../hub-provider';
import { ModalDialog } from './modal-dialog';

export function ResumeModal() {
  const { resumeOpen, setResumeOpen, copyToClipboard } = useHub();
  const printableRef = useRef<HTMLDivElement>(null);

  return (
    <ModalDialog
      open={resumeOpen}
      onClose={() => setResumeOpen(false)}
      labelledBy="resume-modal-title"
      panelClassName="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6 shadow-modal animate-view"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
        <div>
          <h3 id="resume-modal-title" className="font-display text-base font-bold text-ink">
            Hrishikesh Bharti — Formatted Curriculum Vitae
          </h3>
          <p className="text-xs text-muted">Print-ready A4 layout • Save as PDF or copy plain text</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/hrishikesh-bharti-resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-mastery/50"
          >
            <Download className="h-3.5 w-3.5 text-mastery" />
            PDF File
          </a>
          <button
            type="button"
            onClick={() => {
              if (printableRef.current) {
                copyToClipboard(printableRef.current.innerText, 'Full Resume text copied to clipboard');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/50"
          >
            <Copy className="h-3.5 w-3.5 text-brand" />
            Copy Text
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => setResumeOpen(false)}
            className="rounded-lg p-1.5 text-muted hover:bg-obsidian hover:text-ink"
            aria-label="Close resume modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        id="resume-printable"
        ref={printableRef}
        className="mt-4 space-y-4 rounded-xl border border-hairline bg-obsidian p-6 text-xs leading-relaxed text-muted"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink">HRISHIKESH BHARTI</h2>
            <div className="text-xs font-semibold text-brand">SOFTWARE DEVELOPER</div>
          </div>
          <div className="space-y-0.5 text-[11px] sm:text-right">
            <div>+91-7209739906 | hrishikesh.bharti.dev@gmail.com</div>
            <div>linkedin.com/in/rishikesh-bharti | github.com/hkbharti</div>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Summary</div>
          <p className="mt-1">
            Java Software Engineer with 2+ years at Tata Consultancy Services, focused on backend development with Java
            and Spring Boot. I write clean, scalable Java code, work confidently with SQL and Linux, and handle DevOps
            automation and CI/CD pipelines using Jenkins and Docker for reliable releases. I also bring a working
            knowledge of AI and ML to build smarter, future-ready solutions.
          </p>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Technical Skills</div>
          <div className="mt-1 space-y-0.5">
            <div>
              <strong className="text-ink">Languages:</strong> Java (Primary), SQL, Python, Bash
            </div>
            <div>
              <strong className="text-ink">Frameworks:</strong> Spring Boot, JUnit, REST API Development
            </div>
            <div>
              <strong className="text-ink">Developer Tools:</strong> Git, Jenkins, Docker, Linux, CI/CD Pipelines
            </div>
            <div>
              <strong className="text-ink">Databases:</strong> MySQL, Oracle DB, DBMS Concepts
            </div>
            <div>
              <strong className="text-ink">AI/ML Concepts:</strong> Gen AI, LLM, NLP, ML Models
            </div>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Experience</div>
          <div className="mt-2 space-y-3">
            <div>
              <div className="flex flex-wrap justify-between font-semibold text-ink">
                <span>Associate Software Engineer — Tata Consultancy Services</span>
                <span className="text-[11px] text-muted">Aug 2024 – Present | Gurugram, India</span>
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>Optimized Java services for performance and scalability, reaching 99% reliability in production.</li>
                <li>Developed archival features for a client-side application, improving long-term data retention.</li>
                <li>Built and integrated automation jobs in Jenkins to run tests and verify bug fixes automatically.</li>
                <li>Automated deployment workflows with Bash scripting, cutting manual effort by 40%.</li>
                <li>Accelerated release cycles by 30% through streamlined CI/CD practices.</li>
                <li>Maintained zero-downtime CI/CD pipelines using Jenkins and Docker.</li>
                <li>Partnered with QA and DevOps teams to keep production deployments stable and predictable.</li>
                <li>Monitored automation logs and reporting to catch and resolve issues early.</li>
                <li>Recognized with &ldquo;Team of the Year - QA&rdquo; and &ldquo;Delivery Team of the Year&rdquo; awards.</li>
              </ul>
            </div>

            <div>
              <div className="flex flex-wrap justify-between font-semibold text-ink">
                <span>Software Development Intern — MetaBrix Labs</span>
                <span className="text-[11px] text-muted">Nov 2023 – Mar 2024 | Hyderabad, India</span>
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>Built full-stack web testing solutions from scratch, cutting environment setup time by 40%.</li>
                <li>Expanded automated test coverage to catch more issues before release.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Education</div>
            <div className="mt-1 font-semibold text-ink">Lovely Professional University (2020–2024)</div>
            <div>B.Tech — Computer Science • GPA: 7.89/10 • Jalandhar, India</div>
            <div>Coursework: Machine Learning, Artificial Intelligence, DBMS</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink">Projects &amp; Certifications</div>
            <div className="mt-1">
              <strong className="text-ink">CPU Scheduling Algorithms Visualizer:</strong> Java, OOP, Algorithm Design
              (Mar 2023 – Jun 2023)
            </div>
            <div>
              <strong className="text-ink">Certifications:</strong> DSA (Self-Paced), NLP, DBMS •{' '}
              <strong className="text-ink">Languages:</strong> English, Hindi
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
