import React from 'react';
import { AppState, JournalEntry } from '../types';

interface Props { state: AppState; }

function calcStreak(entries: JournalEntry[]) {
  const dates = [...new Set(entries.map(e => e.createdAt?.slice(0, 10)))].sort().reverse();
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const ymd = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    if (dates.includes(ymd)) streak++;
    else if (i > 0) break;
  }
  return streak;
}

function calcLongest(entries: JournalEntry[]) {
  const dates = [...new Set(entries.map(e => e.createdAt?.slice(0, 10)))].sort() as string[];
  let max = 0, cur = 0;
  for (let i = 0; i < dates.length; i++) {
    if (i === 0) { cur = 1; continue; }
    const diff = (new Date(dates[i]).getTime() - new Date(dates[i-1]).getTime()) / 86400000;
    if (diff === 1) cur++;
    else cur = 1;
    max = Math.max(max, cur);
  }
  return max;
}

export const InsightsTab: React.FC<Props> = ({ state }) => {
  const dark = state.theme === 'dark';
  const bg = dark ? '#111111' : '#f5f5f5';
  const cardBg = dark ? '#1a1a1a' : '#ffffff';
  const ink = dark ? '#ffffff' : '#111111';
  const sub = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
  const border = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

  const entries = state.journalEntries || [];
  const streak = calcStreak(entries);
  const totalWords = entries.reduce((s, e) => s + (e.wordCount || 0), 0);
  const saved = entries.filter(e => e.isFavorite).length;

  const today = new Date();
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * 86400000);
    return {
      dow: d.toLocaleString('en', { weekday: 'short' }).slice(0, 1),
      day: d.getDate(),
      ymd: d.toISOString().slice(0, 10),
      isToday: i === 6,
    };
  });
  const entryDates = new Set(entries.map(e => e.createdAt?.slice(0, 10)));

  const wordsDisplay = totalWords >= 1000
    ? `${(totalWords / 1000).toFixed(1)}k`
    : String(totalWords);

  return (
    <div style={{ flex: 1, background: bg, overflowY: 'auto' }}>
      {/* Page title */}
      <div style={{ padding: '16px 20px 0', fontSize: 26, fontWeight: 700, color: ink }}>Insights</div>

      {/* Premium banner */}
      <div style={{ margin: '16px 16px 0', borderRadius: 12, background: 'rgba(255,180,180,0.15)', border: '1px solid rgba(255,100,100,0.2)', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <span style={{ color: '#e05555', fontWeight: 700 }}>30% off Premium</span>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>Expires in 1 day</div>
        </div>
        <span style={{ fontSize: 28 }}>👑</span>
      </div>

      {/* YOUR STATS panel */}
      <div style={{ margin: '16px 16px 0', borderRadius: 16, background: cardBg, overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '12px 16px 10px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: `1px solid ${border}` }}>
          <span style={{ fontSize: 16 }}>📊</span>
          <span style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', color: '#8B5CF6', textTransform: 'uppercase' }}>Your Stats</span>
        </div>

        {/* Stats row: Entries · Streak · Words · Saved */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {([
            { val: String(entries.length), label: 'ENTRIES', col: '#8B5CF6' },
            { val: `${streak}d`, label: 'STREAK', col: '#E24B4A' },
            { val: wordsDisplay, label: 'WORDS', col: '#1D9E75' },
            { val: String(saved), label: 'SAVED', col: '#FAC775' },
          ] as { val: string; label: string; col: string }[]).map((s, i) => (
            <React.Fragment key={s.label}>
              {i > 0 && <div style={{ width: 1, height: 28, background: border, flexShrink: 0 }} />}
              <div style={{ flex: 1, textAlign: 'center', padding: '14px 0' }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: s.col, lineHeight: 1 }}>{s.val}</div>
                <div style={{ fontSize: 10, color: sub, marginTop: 4, letterSpacing: '0.08em' }}>{s.label}</div>
              </div>
            </React.Fragment>
          ))}
        </div>

        <div style={{ height: 1, background: border }} />

        {/* Don't-break-the-chain — last 7 days */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '12px 16px' }}>
          {days7.map(d => (
            <div key={d.ymd} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: sub, opacity: d.isToday ? 1 : 0.6 }}>{d.dow}</span>
              <div style={{
                width: 26, height: 26, borderRadius: '50%',
                background: entryDates.has(d.ymd) ? '#1D9E75' : 'transparent',
                border: `1.5px solid ${entryDates.has(d.ymd) ? '#1D9E75' : border}`,
                boxShadow: entryDates.has(d.ymd) ? '0 0 8px rgba(29,158,117,0.5)' : 'none',
                outline: d.isToday ? `2px solid ${entryDates.has(d.ymd) ? '#1D9E75' : '#FAC775'}` : 'none',
                outlineOffset: 2,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11,
              }}>
                {entryDates.has(d.ymd) ? <span style={{ color: '#fff' }}>✓</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '0 16px 12px', fontSize: 12, color: sub }}>🔥 Longest chain: {calcLongest(entries)}</div>
      </div>

      {/* Diary Streak card */}
      <div style={{ margin: '12px 16px 0', borderRadius: 16, background: cardBg, padding: '16px 20px' }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: ink, marginBottom: 4 }}>Diary Streak</div>
        <div style={{ fontSize: 13, color: sub }}>
          Current: <span style={{ color: '#E24B4A', fontWeight: 700 }}>{streak}d</span> &nbsp;·&nbsp; Longest: <span style={{ color: '#8B5CF6', fontWeight: 700 }}>{calcLongest(entries)}d</span>
        </div>
      </div>

      {/* Template promo */}
      <div style={{ margin: '12px 16px 0', borderRadius: 16, padding: 20, background: dark ? '#1e2a3a' : '#eef4ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: ink, marginBottom: 4 }}>No ideas to write about?</div>
          <div style={{ fontSize: 13, color: sub, marginBottom: 12 }}>Try out the writing templates!</div>
          <button style={{ background: dark ? '#2a3a4a' : '#fff', border: `1px solid ${dark ? '#3a4a5a' : '#d0d8e8'}`, borderRadius: 8, padding: '6px 16px', fontSize: 13, fontWeight: 600, color: ink, cursor: 'pointer' }}>Try it</button>
        </div>
        <span style={{ fontSize: 48 }}>💡</span>
      </div>

      {/* Trends */}
      <div style={{ margin: '12px 16px 16px', borderRadius: 16, background: cardBg, padding: '20px' }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: ink, marginBottom: 12 }}>Trends</div>
        <div style={{ color: sub, fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Write a few entries to see your mood trends here.</div>
      </div>
    </div>
  );
};
