import React, { useState } from 'react';
import { AppState } from '../types';
import { PinModal } from './PinModal';

interface Props {
  state: AppState;
  onChangeState: (u: Partial<AppState>) => void;
}

function Row({ label, icon, onClick, dark, value }: { label: string; icon: string; onClick?: () => void; dark: boolean; value?: string }) {
  const ink    = dark ? '#fff' : '#111';
  const sub    = dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)';
  const border = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: `1px solid ${border}`, cursor: 'pointer' }}>
      <span style={{ fontSize: 20, marginRight: 14 }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 15, color: ink }}>{label}</span>
      {value && <span style={{ fontSize: 13, color: sub, marginRight: 6 }}>{value}</span>}
      <span style={{ color: '#22c55e', fontSize: 18 }}>›</span>
    </div>
  );
}

type PinScreen = 'set' | 'change' | null;

export const SettingsTab: React.FC<Props> = ({ state, onChangeState }) => {
  const dark   = state.theme === 'dark';
  const bg     = dark ? '#111111' : '#f5f5f5';
  const ink    = dark ? '#fff' : '#111';
  const accent = '#22c55e';
  const sub    = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';

  const [pinScreen, setPinScreen] = useState<PinScreen>(null);
  const [nameInput, setNameInput] = useState('');
  const [showNameEdit, setShowNameEdit] = useState(false);

  function handlePinSuccess(newPin?: string) {
    onChangeState({ pin: newPin });
    setPinScreen(null);
  }

  const pinLabel = state.pin ? 'Change PIN' : 'Set PIN';
  const pinValue = state.pin ? '••••' : 'Off';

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
        <Row
          label="Your name"
          icon="👤"
          dark={dark}
          value={state.name || ''}
          onClick={() => { setNameInput(state.name || ''); setShowNameEdit(true); }}
        />
        <Row
          label={`Password (PIN) — ${pinLabel}`}
          icon="🔑"
          dark={dark}
          value={pinValue}
          onClick={() => setPinScreen(state.pin ? 'change' : 'set')}
        />
        <Row label="Themes" icon="🎨" onClick={() => onChangeState({ theme: dark ? 'light' : 'dark' })} dark={dark} value={dark ? 'Dark' : 'Light'} />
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

      {/* PIN modal */}
      {pinScreen && (
        <PinModal
          mode={pinScreen}
          dark={dark}
          currentPin={state.pin}
          onSuccess={handlePinSuccess}
          onCancel={() => setPinScreen(null)}
        />
      )}

      {/* Name edit sheet */}
      {showNameEdit && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end',
        }} onClick={() => setShowNameEdit(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            width: '100%', background: dark ? '#1a1a1a' : '#fff',
            borderRadius: '20px 20px 0 0', padding: 24,
          }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: ink, marginBottom: 16 }}>Your name</div>
            <input
              autoFocus
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              placeholder="Enter your name"
              style={{
                width: '100%', padding: '12px 14px', borderRadius: 10, fontSize: 15,
                border: `1.5px solid ${dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}`,
                background: dark ? '#111' : '#f5f5f5', color: ink, outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={() => setShowNameEdit(false)} style={{
                flex: 1, padding: 12, borderRadius: 10, border: 'none',
                background: dark ? '#2a2a2a' : '#eee', color: ink, fontSize: 15, cursor: 'pointer',
              }}>Cancel</button>
              <button onClick={() => { onChangeState({ name: nameInput.trim() }); setShowNameEdit(false); }} style={{
                flex: 1, padding: 12, borderRadius: 10, border: 'none',
                background: accent, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer',
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
