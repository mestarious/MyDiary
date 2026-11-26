import React, { useState } from 'react';
import { AppState } from '../types';

interface Props {
  state: AppState;
  onNavigate: (screen: string) => void;
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export const CalendarTab: React.FC<Props> = ({ state }) => {
  const dark = state.theme === 'dark';
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const entryDates = new Set((state.journalEntries || []).map(e => e.createdAt?.slice(0, 10)));
  const todayStr = today.toISOString().slice(0, 10);

  const isToday = (d: number) => `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}` === todayStr;
  const hasEntry = (d: number) => entryDates.has(`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);

  const bg = dark ? '#111111' : '#ffffff';
  const ink = dark ? '#ffffff' : '#111111';
  const sub = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)';

  return (
    <div style={{ flex: 1, background: bg, overflowY: 'auto', padding: '16px' }}>
      {/* Month header */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
        <button onClick={() => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); }}
          style={{ background: 'none', border: 'none', color: ink, fontSize: 20, cursor: 'pointer', padding: '4px 8px' }}>‹</button>
        <span style={{ fontSize: 22, fontWeight: 700, color: ink, flex: 1, textAlign: 'center' }}>
          {MONTHS[month]} <span style={{ fontSize: 14, color: '#22c55e' }}>▾</span>
        </span>
        <button onClick={() => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); }}
          style={{ background: 'none', border: 'none', color: ink, fontSize: 20, cursor: 'pointer', padding: '4px 8px' }}>›</button>
      </div>

      {/* Day headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 8 }}>
        {DOW.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 12, fontWeight: 500, color: sub, paddingBottom: 8 }}>{d}</div>
        ))}
      </div>

      {/* Date grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: '4px 0' }}>
        {cells.map((d, i) => (
          <div key={i} style={{ textAlign: 'center', padding: '6px 0', position: 'relative' }}>
            {d !== null && (
              <>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 36, height: 36, borderRadius: '50%',
                  background: isToday(d) ? '#22c55e' : 'transparent',
                  color: isToday(d) ? '#fff' : ink,
                  fontWeight: isToday(d) ? 700 : 400,
                  fontSize: 15, cursor: 'pointer',
                }}>
                  {d}
                </span>
                {hasEntry(d) && !isToday(d) && (
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e', margin: '2px auto 0' }}/>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      {/* Template promo card */}
      <div style={{ marginTop: 24, borderRadius: 16, padding: 20, background: dark ? '#1e2a3a' : '#eef4ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: ink, marginBottom: 4 }}>No ideas to write about?</div>
          <div style={{ fontSize: 13, color: sub, marginBottom: 12 }}>Try out the writing templates!</div>
          <button style={{ background: dark ? '#2a3a4a' : '#fff', border: `1px solid ${dark ? '#3a4a5a' : '#d0d8e8'}`, borderRadius: 8, padding: '6px 16px', fontSize: 13, fontWeight: 600, color: ink, cursor: 'pointer' }}>Try it</button>
        </div>
        <span style={{ fontSize: 48 }}>💡</span>
      </div>
    </div>
  );
};
