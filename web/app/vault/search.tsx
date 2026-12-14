'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Note } from '../../lib/vault';

export default function Search({ notes }: { notes: Note[] }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const topics = [...new Set(notes.map(note => note.topic))].sort();
  const term = query.toLowerCase().trim();
  const matches = notes.filter(note =>
    (!topic || topic === note.topic) &&
    [note.title, note.topic, note.body].some(value => value.toLowerCase().includes(term))
  );

  return (
    <section className="card" aria-label="Find notes">
      <label htmlFor="search">Search by title, topic or content</label>
      <input id="search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
      <label className="vault-topic">
        Topic
        <select value={topic} onChange={event => setTopic(event.target.value)}>
          <option value="">All topics</option>
          {topics.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <p role="status">{matches.length} {matches.length === 1 ? 'result' : 'results'}</p>
      {matches.map(note => (
        <Link className="row" key={note.slug} href={`/vault/${note.slug}`}>
          <span>{note.title}</span>
          <small>{note.topic} ↗</small>
        </Link>
      ))}
      {!matches.length && <p>Try a shorter phrase or another topic.</p>}
    </section>
  );
}
