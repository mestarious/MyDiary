import React from 'react';
import { AppState } from '../types';

interface Props {
  state: AppState;
  onChangeState: (u: Partial<AppState>) => void;
}

function Row({ label, icon, onClick, dark }: { label: string; icon: string; onClick?: () => void; dark: boolean }) {
  const ink = dark ? '#fff' : '#111';
  const border = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: `1px solid ${border}`, cursor: 'pointer' }}>
      <span style={{ fontSize: 20, marginRight: 14 }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 15, color: ink }}>{label}</span>
      <span style={{ color: '#22c55e', fontSize: 18 }}>›</span>
    </div>
  );
}

export const SettingsTab: React.FC<Props> = ({ state, onChangeState }) => {
  const dark = state.theme === 'dark';
  const bg = dark ? '#111111' : '#f5f5f5';
  const ink = dark ? '#fff' : '#111';
  const accent = '#22c55e';
  const sub = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';

  return (
    <div style={{ flex: 1, background: bg, overflowY: 'auto' }}>
      <div style={{ padding: '16px 20px 0', fontSize: 26, fontWeight: 700, color: ink }}>Settings</div>

      {/* Premium banner */}
      <div style={{ margin: '16px', borderRadius: 12, background: 'rgba(255,180,180,0.15)', border: '1px solid rgba(255,100,100,0.2)', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <span style={{ color: '#e05555', fontWeight: 700 }}>30% off Premium</span>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>Expires in 1 day</div>
        </div>
        <span style={{ fontSize: 28 }}>👑</span>
      </div>

      {/* Personal */}
      <div style={{ padding: '0 20px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: accent, letterSpacing: 1, marginBottom: 4 }}>PERSONAL</div>
        <Row label="Your name" icon="👤" dark={dark} />
        <Row label="Password (PIN)" icon="🔑" dark={dark} />
        <Row label="Themes" icon="🎨" onClick={() => onChangeState({ theme: dark ? 'light' : 'dark' })} dark={dark} />
        <Row label="Logging" icon="📋" dark={dark} />
      </div>

      {/* My Data */}
      <div style={{ padding: '16px 20px 0' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: accent, letterSpacing: 1, marginBottom: 4 }}>MY DATA</div>
        <Row label="Backup & Restore" icon="☁️" dark={dark} />
        <Row label="Delete app data" icon="🗑️" dark={dark} />
      </div>

      {/* Reminders */}
      <div style={{ padding: '16px 20px 0' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: accent, letterSpacing: 1, marginBottom: 4 }}>REMINDERS</div>
        <Row label="Daily reminder" icon="🔔" dark={dark} />
      </div>

      <div style={{ height: 40 }}/>
    </div>
  );
};
