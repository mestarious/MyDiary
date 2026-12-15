import React, { useState } from 'react';
import { AppState } from '../types';
import { localYmd } from '../utils';
import { ACCENT, MOOD_EMOJI, palette } from '../theme';

interface Props {
  state: AppState;
  onNew: () => void;
  onOpen: (id: number) => void;
}

const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export const CalendarTab: React.FC<Props> = ({ state, onNew, onOpen }) => {
  const dark = state.theme === 'dark';
  const p = palette(dark);
  const today = new Date();
  const todayStr = localYmd(today);
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(todayStr);

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const entries = state.journalEntries || [];
  const entryDates = new Set(entries.map(e => localYmd(e.createdAt)));
  const ymdOf = (d: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dayEntries = entries.filter(e => localYmd(e.createdAt) === selected).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const monthCount = entries.filter(e => localYmd(e.createdAt).startsWith(ymdOf(1).slice(0, 7))).length;

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear()); setMonth(d.getMonth());
  };
  const navBtn: React.CSSProperties = {
    width: 36, height: 36, borderRadius: 12, background: p.card, border: `1px solid ${p.border}`,
    color: p.ink, fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
  };
  const selectedLabel = new Date(selected + 'T12:00:00').toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div style={{ flex: 1, background: p.bg, overflowY: 'auto', padding: '20px 16px 100px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: p.ink, letterSpacing: -0.5 }}>
            {new Date(year, month).toLocaleString('en', { month: 'long' })} <span style={{ color: p.sub, fontWeight: 600 }}>{year}</span>
          </div>
          <div style={{ fontSize: 13, color: p.sub, marginTop: 2 }}>{monthCount} {monthCount === 1 ? 'entry' : 'entries'} this month</div>
        </div>
        <button aria-label="Previous month" onClick={() => shift(-1)} style={navBtn}>‹</button>
        <button aria-label="Next month" onClick={() => shift(1)} style={navBtn}>›</button>
      </div>

      <div style={{ background: p.card, border: `1px solid ${p.border}`, borderRadius: 20, padding: '14px 8px 10px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 6 }}>
          {DOW.map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: p.faint, letterSpacing: 0.5, textTransform: 'uppercase' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', rowGap: 4 }}>
          {cells.map((d, i) => {
            if (d === null) return <div key={i} />;
            const ymd = ymdOf(d);
            const isToday = ymd === todayStr, isSel = ymd === selected, has = entryDates.has(ymd);
            return (
              <button key={i} onClick={() => setSelected(ymd)} aria-label={ymd} aria-pressed={isSel}
                style={{ background: 'none', border: 'none', padding: '4px 0', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', WebkitTapHighlightColor: 'transparent' }}>
                <span style={{
                  width: 38, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isSel ? ACCENT : isToday ? 'rgba(139,92,246,0.15)' : 'transparent',
                  color: isSel ? '#fff' : isToday ? ACCENT : p.ink,
                  fontWeight: isSel || isToday ? 800 : 500, fontSize: 15, transition: 'background 0.15s',
                }}>{d}</span>
                <span style={{ width: 5, height: 5, borderRadius: '50%', marginTop: 3, background: has ? (isSel ? ACCENT : '#1D9E75') : 'transparent' }} />
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 22, fontSize: 13, fontWeight: 700, color: p.sub, textTransform: 'uppercase', letterSpacing: 1 }}>{selectedLabel}</div>
      {dayEntries.length === 0 ? (
        <div style={{ marginTop: 10, borderRadius: 18, padding: 18, background: p.card, border: `1px dashed ${p.border}`, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 30 }}>✍️</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: p.ink }}>Nothing written {selected === todayStr ? 'yet today' : 'this day'}</div>
            <div style={{ fontSize: 13, color: p.sub, marginTop: 2 }}>No ideas? Try a writing template.</div>
          </div>
          <button onClick={onNew} style={{ background: ACCENT, color: '#fff', border: 'none', borderRadius: 12, padding: '8px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Write</button>
        </div>
      ) : (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {dayEntries.map(e => (
            <button key={e.id} onClick={() => onOpen(e.id)} style={{ borderRadius: 16, padding: '12px 14px', background: p.card, border: `1px solid ${p.border}`, display: 'flex', gap: 12, alignItems: 'center', textAlign: 'left', cursor: 'pointer', width: '100%' }}>
              <span style={{ fontSize: 24 }}>{e.mood ? MOOD_EMOJI[e.mood] : '📝'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: p.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title || e.body.slice(0, 60) || 'Untitled'}</div>
                <div style={{ fontSize: 12, color: p.sub, marginTop: 2 }}>
                  {new Date(e.createdAt).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })} · {e.wordCount} words
                </div>
              </div>
              <span style={{ color: p.faint, fontSize: 20 }}>›</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
