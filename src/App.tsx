import React, { useState, useEffect, useCallback } from 'react';
import { AppState } from './types';
import { defaultState } from './state/defaultState';
import { JournalTab } from './components/JournalTab';
import { CalendarTab } from './components/CalendarTab';
import { InsightsTab } from './components/InsightsTab';
import { SettingsTab } from './components/SettingsTab';
import { PinModal } from './components/PinModal';

const STORAGE_KEY = 'mydiary_state';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultState, ...JSON.parse(raw) };
  } catch {}
  return defaultState;
}

function saveState(s: AppState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

type Tab = 'diary' | 'calendar' | 'insights' | 'settings';

export default function App() {
  const [state, setState]       = useState<AppState>(loadState);
  const [tab, setTab]           = useState<Tab>('diary');
  const [triggerNew, setTriggerNew] = useState(0);
  const [locked, setLocked]     = useState(() => !!loadState().pin);

  const dark   = state.theme === 'dark';
  const bg     = dark ? '#111111' : '#f5f5f5';
  const navBg  = dark ? '#1a1a1a' : '#ffffff';
  const navBorder = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const accent = '#22c55e';

  useEffect(() => { saveState(state); }, [state]);

  const onChangeState = useCallback((update: Partial<AppState>) => {
    setState(s => ({ ...s, ...update }));
  }, []);

  function NavIcon({ id, label, icon }: { id: Tab; label: string; icon: string }) {
    const active = tab === id;
    return (
      <button onClick={() => setTab(id)} style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'none', border: 'none', cursor: 'pointer', padding: '8px 0', gap: 2,
      }}>
        <span style={{ fontSize: 22, opacity: active ? 1 : 0.5 }}>{icon}</span>
        <span style={{ fontSize: 10, color: active ? accent : (dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'), fontWeight: active ? 700 : 400 }}>{label}</span>
      </button>
    );
  }

  // PIN lock screen
  if (locked && state.pin) {
    return (
      <div style={{ height: '100dvh', maxWidth: 480, margin: '0 auto' }}>
        <PinModal
          mode="lock"
          dark={dark}
          currentPin={state.pin}
          onSuccess={() => setLocked(false)}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: bg, maxWidth: 480, margin: '0 auto', position: 'relative', overflow: 'hidden' }}>
      {/* Tab content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'diary' && (
          <JournalTab
            state={state}
            onChangeState={onChangeState}
            onNavigate={() => {}}
            onMenuOpen={() => {}}
            triggerNew={triggerNew}
          />
        )}
        {tab === 'calendar' && <CalendarTab state={state} onNavigate={() => {}} />}
        {tab === 'insights' && <InsightsTab state={state} />}
        {tab === 'settings' && <SettingsTab state={state} onChangeState={onChangeState} />}
      </div>

      {/* Bottom nav */}
      <div style={{
        position: 'relative',
        display: 'flex', alignItems: 'center',
        background: navBg, borderTop: `1px solid ${navBorder}`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        height: 60,
      }}>
        <NavIcon id="diary" label="Diary" icon="📖" />
        <NavIcon id="calendar" label="Calendar" icon="📅" />

        {/* FAB — lifted above the nav bar */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <button
            onClick={() => { setTab('diary'); setTriggerNew(n => n + 1); }}
            style={{
              position: 'absolute',
              bottom: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 56, height: 56, borderRadius: '50%',
              background: accent, border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(34,197,94,0.45)',
              zIndex: 10,
            }}
          >
            <span style={{ fontSize: 28, color: '#fff', lineHeight: 1, marginTop: -2 }}>+</span>
          </button>
        </div>

        <NavIcon id="insights" label="Insights" icon="💡" />
        <NavIcon id="settings" label="Settings" icon="⚙️" />
      </div>
    </div>
  );
}
