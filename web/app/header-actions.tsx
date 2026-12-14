'use client';

import Link from 'next/link';
import ResumePreview from './resume-preview';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const metrics = [
  ['Experience', '2+ Years', 'TCS + MetaBrix'],
  ['Reliability', '99%', 'Production Java services'],
  ['Deploy effort', '−40%', 'Bash automation'],
  ['Release speed', '+30%', 'Streamlined CI/CD'],
];

const stack = ['Java (Primary)', 'Spring Boot', 'REST APIs & JUnit', 'MySQL / Oracle DB', 'Jenkins & Docker', 'Linux & Bash', 'Python / NLP / LLM'];

export default function HeaderActions() {
  const router = useRouter();
  useEffect(() => {
    function openSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        router.push('/vault');
      }
    }
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, [router]);

  const introduction = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('');

  function toggleTheme() {
    const root = document.documentElement;
    const isDark = root.dataset.theme === 'dark' ||
      (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const theme = isDark ? 'light' : 'dark';
    root.dataset.theme = theme;
    try { localStorage.setItem('hub-theme', theme); } catch {}
  }

  async function copyContact(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(label + ' copied.');
    } catch {
      setMessage('Unable to copy. ' + label + ': ' + value);
    }
  }

  return (
    <div className="header-actions">
      <button type="button" className="button header-introduction" onClick={() => { setMessage(''); introduction.current?.showModal(); }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46L12.06 9H20a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46L11.94 14z" />
        </svg>
        Introduction
      </button>
      <Link className="button header-search" href="/vault" aria-label="Search knowledge vault" aria-keyshortcuts="Control+K Meta+K" title="Search knowledge vault">
        <span aria-hidden="true">⌕</span><span>Search</span>
      </Link>
      <Link className="button header-owner" href="/login">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Owner Login
      </Link>
      <ResumePreview />
      <button type="button" className="button theme-toggle" onClick={toggleTheme}>
        <span className="switch-light">
          <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>
          <span className="header-visually-hidden">Switch to light mode</span>
        </span>
        <span className="switch-dark">
          <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/></svg>
          <span className="header-visually-hidden">Switch to dark mode</span>
        </span>
      </button>
      <dialog ref={introduction} className="introduction" aria-labelledby="introduction-title">
        <div className="intro-heading">
          <div>
            <h2 id="introduction-title">Hrishikesh Bharti</h2>
            <p>Backend Java &amp; Spring Boot Engineer · TCS</p>
          </div>
          <form method="dialog"><button className="intro-close" aria-label="Close introduction">×</button></form>
        </div>
        <div className="intro-metrics">
          {metrics.map(([label, value, description]) => (
            <div className="intro-metric" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small>{description}</small>
            </div>
          ))}
        </div>
        <section className="intro-awards" aria-labelledby="intro-awards-title">
          <h3 id="intro-awards-title">Recognition at TCS</h3>
          <ul><li>Team of the Year - QA</li><li>Delivery Team of the Year</li></ul>
        </section>
        <section className="intro-stack" aria-labelledby="intro-stack-title">
          <h3 id="intro-stack-title">Core skills</h3>
          <ul>{stack.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
        <section className="intro-education" aria-labelledby="intro-education-title">
          <h3 id="intro-education-title">Education</h3>
          <strong>B.Tech Computer Science — LPU (2020–2024)</strong>
          <p>GPA: 7.89 / 10 · ML, AI, DBMS · Certifications: DSA, NLP, DBMS</p>
        </section>
        <div className="intro-actions">
          <a className="button primary" href="/hrishikesh-bharti-resume.pdf" target="_blank" rel="noopener noreferrer">View / print résumé PDF</a>
          <div>
            <button type="button" className="button" onClick={() => copyContact('hrishikesh.bharti.dev@gmail.com', 'Email')}>Copy email</button>
            <button type="button" className="button" onClick={() => copyContact('+91-7209739906', 'Phone')}>Copy phone</button>
          </div>
          <p role="status">{message}</p>
        </div>
      </dialog>
    </div>
  );
}
