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

  const entries = state.journalEntries || [];
  const moods = entries.filter(e => e.mood).length;
  const streak = calcStreak(entries);

  const today = new Date();
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6-i) * 86400000);
    return { day: d.getDate(), month: d.toLocaleString('en',{month:'short'}), ymd: d.toISOString().slice(0,10) };
  });
  const entryDates = new Set(entries.map(e => e.createdAt?.slice(0,10)));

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

      {/* Stats */}
      <div style={{ margin: '16px', borderRadius: 16, background: cardBg, padding: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
        {([['Entries', entries.length], ['Moods', moods], ['Streak', streak]] as [string, number][]).map(([label, val]) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: ink }}>{val}</div>
            <div style={{ fontSize: 12, color: sub, marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Diary Streak */}
      <div style={{ margin: '0 16px 16px', borderRadius: 16, background: cardBg, padding: '20px' }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: ink, marginBottom: 16 }}>Diary Streak</div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {days7.map(({ day, month, ymd }) => (
            <div key={ymd} style={{ textAlign: 'center' }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                border: `1.5px solid ${entryDates.has(ymd) ? '#22c55e' : (dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)')}`,
                background: entryDates.has(ymd) ? '#22c55e' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 6px', fontSize: 14, color: entryDates.has(ymd) ? '#fff' : sub,
              }}>
                {entryDates.has(ymd) ? '✓' : '+'}
              </div>
              <div style={{ fontSize: 12, color: ink, fontWeight: 500 }}>{day}</div>
              <div style={{ fontSize: 10, color: sub }}>{month}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12, fontSize: 13, color: sub }}>🔥 Longest chain: {calcLongest(entries)}</div>
      </div>

      {/* Template promo */}
      <div style={{ margin: '0 16px 16px', borderRadius: 16, padding: 20, background: dark ? '#1e2a3a' : '#eef4ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: ink, marginBottom: 4 }}>No ideas to write about?</div>
          <div style={{ fontSize: 13, color: sub, marginBottom: 12 }}>Try out the writing templates!</div>
          <button style={{ background: dark ? '#2a3a4a' : '#fff', border: `1px solid ${dark ? '#3a4a5a' : '#d0d8e8'}`, borderRadius: 8, padding: '6px 16px', fontSize: 13, fontWeight: 600, color: ink, cursor: 'pointer' }}>Try it</button>
        </div>
        <span style={{ fontSize: 48 }}>💡</span>
      </div>

      {/* Trends */}
      <div style={{ margin: '0 16px 16px', borderRadius: 16, background: cardBg, padding: '20px' }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: ink, marginBottom: 12 }}>Trends</div>
        <div style={{ color: sub, fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Write a few entries to see your mood trends here.</div>
      </div>
    </div>
  );
};
