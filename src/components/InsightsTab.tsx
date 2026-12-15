import React from 'react';
import { AppState, JournalMood } from '../types';
import { localYmd, calcStreak, calcLongest } from '../utils';
import { ACCENT, MOOD_EMOJI, palette } from '../theme';

interface Props { state: AppState; onNew: () => void; }

const MOODS: { id: JournalMood; label: string; col: string }[] = [
  { id: 'amazing',  label: 'Amazing',  col: '#8B5CF6' },
  { id: 'good',     label: 'Good',     col: '#1D9E75' },
  { id: 'okay',     label: 'Okay',     col: '#FAC775' },
  { id: 'bad',      label: 'Bad',      col: '#F59E0B' },
  { id: 'terrible', label: 'Terrible', col: '#E24B4A' },
];

export const InsightsTab: React.FC<Props> = ({ state, onNew }) => {
  const dark = state.theme === 'dark';
  const p = palette(dark);

  const entries = state.journalEntries || [];
  const dates = entries.map(e => e.createdAt);
  const streak = calcStreak(dates);
  const longest = calcLongest(dates);
  const totalWords = entries.reduce((s, e) => s + (e.wordCount || 0), 0);
  const saved = entries.filter(e => e.isFavorite).length;
  const entryDays = new Set(dates.map(localYmd));
  const wordsDisplay = totalWords >= 1000 ? `${(totalWords / 1000).toFixed(1)}k` : String(totalWords);

  const t = new Date();
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - (6 - i));
    return { dow: d.toLocaleString('en', { weekday: 'narrow' }), ymd: localYmd(d), isToday: i === 6 };
  });

  const moodCounts = MOODS.map(m => ({ ...m, n: entries.filter(e => e.mood === m.id).length }));
  const moodTotal = moodCounts.reduce((s, m) => s + m.n, 0);

  const card: React.CSSProperties = { margin: '12px 16px 0', borderRadius: 20, background: p.card, border: `1px solid ${p.border}`, overflow: 'hidden' };
  const label: React.CSSProperties = { fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: ACCENT, textTransform: 'uppercase' };

  return (
    <div style={{ flex: 1, background: p.bg, overflowY: 'auto', paddingBottom: 100 }}>
      <div style={{ padding: '20px 20px 4px', fontSize: 26, fontWeight: 800, color: p.ink, letterSpacing: -0.5 }}>Insights</div>
      <div style={{ padding: '0 20px', fontSize: 13, color: p.sub }}>
        {streak > 0 ? `🔥 ${streak}-day streak — keep it going!` : entries.length ? 'Write today to start a new streak.' : 'Your stats will grow as you write.'}
      </div>

      {/* Stats */}
      <div style={{ ...card, marginTop: 16 }}>
        <div style={{ padding: '14px 16px 12px', borderBottom: `1px solid ${p.border}` }}><span style={label}>📊 Your Stats</span></div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {[
            { val: String(entries.length), label: 'Entries', col: '#8B5CF6' },
            { val: `${streak}d`, label: 'Streak', col: '#E24B4A' },
            { val: wordsDisplay, label: 'Words', col: '#1D9E75' },
            { val: String(saved), label: 'Saved', col: '#FAC775' },
          ].map((s, i) => (
            <React.Fragment key={s.label}>
              {i > 0 && <div style={{ width: 1, height: 30, background: p.border }} />}
              <div style={{ flex: 1, textAlign: 'center', padding: '16px 0' }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: s.col, lineHeight: 1 }}>{s.val}</div>
                <div style={{ fontSize: 10, color: p.sub, marginTop: 6, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>{s.label}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Streak chain */}
      <div style={{ ...card, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 14 }}>
          <span style={{ ...label, flex: 1 }}>🔗 Don't break the chain</span>
          <span style={{ fontSize: 12, color: p.sub }}>Best: <b style={{ color: p.ink }}>{longest}d</b></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {days7.map(d => {
            const has = entryDays.has(d.ymd);
            return (
              <div key={d.ymd} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: d.isToday ? p.ink : p.sub }}>{d.dow}</span>
                <div style={{
                  width: 34, height: 34, borderRadius: '50%',
                  background: has ? '#1D9E75' : 'transparent',
                  border: `2px ${has ? 'solid' : 'dashed'} ${has ? '#1D9E75' : d.isToday ? '#FAC775' : p.border}`,
                  boxShadow: has ? '0 0 12px rgba(29,158,117,0.45)' : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14, fontWeight: 800,
                }}>{has ? '✓' : ''}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mood breakdown */}
      <div style={{ ...card, padding: 16 }}>
        <div style={{ ...label, marginBottom: 14 }}>🌈 Mood breakdown</div>
        {moodTotal === 0 ? (
          <div style={{ color: p.sub, fontSize: 13, textAlign: 'center', padding: '12px 0' }}>Add a mood to your entries to see how you've been feeling.</div>
        ) : moodCounts.map(m => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: 18, width: 24 }}>{MOOD_EMOJI[m.id]}</span>
            <span style={{ fontSize: 13, color: p.ink, width: 64 }}>{m.label}</span>
            <div style={{ flex: 1, height: 8, borderRadius: 4, background: p.cardHi, overflow: 'hidden' }}>
              <div style={{ width: `${(m.n / moodTotal) * 100}%`, height: '100%', background: m.col, borderRadius: 4, transition: 'width 0.4s' }} />
            </div>
            <span style={{ fontSize: 12, color: p.sub, width: 22, textAlign: 'right' }}>{m.n}</span>
          </div>
        ))}
      </div>

      {/* Prompt */}
      <div style={{ ...card, padding: 18, display: 'flex', alignItems: 'center', gap: 14, background: dark ? 'linear-gradient(135deg,#1c1433,#111114)' : 'linear-gradient(135deg,#efe9ff,#f5f5f8)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: p.ink }}>No ideas to write about?</div>
          <div style={{ fontSize: 13, color: p.sub, margin: '4px 0 12px' }}>Try one of the writing templates.</div>
          <button onClick={onNew} style={{ background: ACCENT, color: '#fff', border: 'none', borderRadius: 12, padding: '8px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Try it</button>
        </div>
        <span style={{ fontSize: 46 }}>💡</span>
      </div>
    </div>
  );
};
