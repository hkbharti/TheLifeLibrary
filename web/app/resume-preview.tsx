'use client';

import { useRef, useState } from 'react';
import { certifications, cpuVisualizer, education, experience, skillGroups, spokenLanguages } from '../lib/portfolio';

export default function ResumePreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLElement>(null);
  const [status, setStatus] = useState('');

  async function copyText() {
    if (!content.current) return;
    try {
      await navigator.clipboard.writeText(content.current.innerText);
      setStatus('Résumé copied.');
    } catch {
      setStatus('Copy unavailable. You can select and copy the text.');
    }
  }

  return (
    <>
      <button type="button" className="button header-resume" aria-label="Résumé" title="Résumé" onClick={() => {
        setStatus('');
        dialog.current?.showModal();
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h8" />
        </svg>
      </button>

      <dialog ref={dialog} className="resume-preview" aria-labelledby="resume-preview-title">
        <header className="resume-preview-toolbar">
          <div>
            <h2 id="resume-preview-title">Hrishikesh Bharti — Formatted Curriculum Vitae</h2>
            <p>Print-ready A4 layout · Save as PDF or copy plain text</p>
          </div>
          <div className="resume-preview-controls">
            <button type="button" className="button" onClick={copyText}>Copy Text</button>
            <button type="button" className="button primary" onClick={() => window.print()}>Print / Save PDF</button>
            <form method="dialog"><button className="intro-close" aria-label="Close résumé">×</button></form>
          </div>
        </header>
        <p className="resume-copy-status" role="status">{status}</p>
        <article ref={content} className="resume-preview-paper">
          <div className="resume-preview-identity">
            <div>
              <h3>HRISHIKESH BHARTI</h3>
              <strong>SOFTWARE DEVELOPER</strong>
            </div>
            <address>
              <a href="tel:+917209739906">+91-7209739906</a> | <a href="mailto:hrishikesh.bharti.dev@gmail.com">hrishikesh.bharti.dev@gmail.com</a><br />
              <a href="https://www.linkedin.com/in/rishikesh-bharti">linkedin.com/in/rishikesh-bharti</a> | <a href="https://github.com/hkbharti">github.com/hkbharti</a>
            </address>
          </div>
          <section>
            <h4>Summary</h4>
            <p>Java software engineer with over two years at Tata Consultancy Services. I build Java and Spring Boot services, work with SQL and Linux, and automate releases with Jenkins and Docker. I also have a working knowledge of AI and machine learning.</p>
          </section>
          <section>
            <h4>Technical skills</h4>
            {skillGroups.map(group => <p key={group.name}><strong>{group.name}:</strong> {group.items.join(', ')}</p>)}
          </section>
          <section>
            <h4>Experience</h4>
            {experience.map(job => (
              <div className="resume-preview-job" key={job.company}>
                <div><strong>{job.role} — {job.company}</strong><span>{job.dates} | {job.location}</span></div>
                <ul>
                  {job.highlights.map(item => <li key={item}>{item}</li>)}
                  {job.awards?.map(award => <li key={award}>Team award · {award}</li>)}
                </ul>
              </div>
            ))}
          </section>
          <section>
            <h4>Project</h4>
            <p><strong>{cpuVisualizer.name}</strong> · {cpuVisualizer.dates}</p>
            <p>{cpuVisualizer.summary} It covers FCFS, SJF, SRT, and Round Robin.</p>
          </section>
          <section>
            <h4>Education</h4>
            <p><strong>{education.degree} — {education.institution}</strong></p>
            <p>{education.details}</p>
            <p>{education.coursework}</p>
          </section>
          <section>
            <h4>Certifications and languages</h4>
            <p>{certifications.join(' · ')}</p>
            <p>{spokenLanguages.join(' and ')}</p>
          </section>
        </article>
      </dialog>
    </>
  );
}
