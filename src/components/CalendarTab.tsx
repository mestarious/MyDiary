import { useState } from 'react';
import type { AppState } from '../types';
import { entryDay, localDay } from '../utils/diaryDates';

interface Props {
  state: AppState;
  onTemplates: () => void;
  onEntry: (id: number) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarTab({ state, onTemplates, onEntry }: Props) {
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState(() => localDay());
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const start = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const today = localDay();
  const entries = state.journalEntries;
  const dates = new Set(entries.map(entryDay));
  const selectedEntries = entries.filter(entry => entryDay(entry) === selected)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function changeMonth(offset: number) {
    const next = new Date(year, monthIndex + offset, 1);
    setMonth(next);
    setSelected(localDay(next));
  }

  return (
    <section className="diary-calendar" aria-label="Diary calendar">
      <div className="calendar-heading">
        <button onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
        <h1>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h1>
        <button onClick={() => changeMonth(1)} aria-label="Next month">›</button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map(day => <span key={day} className="calendar-weekday">{day}</span>)}
        {Array.from({ length: start }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
        {Array.from({ length: days }, (_, index) => {
          const date = new Date(year, monthIndex, index + 1);
          const key = localDay(date);
          const hasEntries = dates.has(key);
          return (
            <button key={key} onClick={() => setSelected(key)} aria-pressed={selected === key}
              aria-current={key === today ? 'date' : undefined}
              aria-label={`${date.toLocaleDateString('en', { dateStyle: 'long' })}${hasEntries ? ', has entries' : ''}`}>
              {index + 1}{hasEntries && <span aria-hidden="true" className="calendar-dot" />}
            </button>
          );
        })}
      </div>
      <div className="calendar-entries">
        <h2>{new Date(`${selected}T00:00:00`).toLocaleDateString('en', { dateStyle: 'long' })}</h2>
        {selectedEntries.length === 0 && <p>No entries on this day.</p>}
        {selectedEntries.map(entry => (
          <button key={entry.id} className="settings-row" onClick={() => onEntry(entry.id)}>
            {entry.title.trim() || entry.body.trim().slice(0, 60) || (entry.voiceNote ? 'Voice note' : 'Untitled entry')}
          </button>
        ))}
      </div>
      <button className="calendar-templates" onClick={onTemplates}>Browse writing templates</button>
    </section>
  );
}
