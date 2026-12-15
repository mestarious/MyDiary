import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from './types';
import { defaultState } from './state/defaultState';
import { JournalTab } from './components/JournalTab';
import { CalendarTab } from './components/CalendarTab';
import { InsightsTab } from './components/InsightsTab';
import { SettingsTab } from './components/SettingsTab';
import { PinModal } from './components/PinModal';
import { RecoveryModal } from './components/RecoveryModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { hasPin, checkPin, checkRecovery, pinFields, newSalt, wipeAllData } from './security';
import { ACCENT, ACCENT_GRAD, palette } from './theme';

const STORAGE_KEY = 'mydiary_state';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultState, ...JSON.parse(raw) };
  } catch {}
  return defaultState;
}

type Tab = 'diary' | 'calendar' | 'insights' | 'settings';

const NAV_ICONS: Record<Tab, React.ReactNode> = {
  diary:    <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2.5zM4 19.5A2 2 0 0 0 6 22h13M9 7h6M9 11h4" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  insights: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};
const NAV_LABELS: Record<Tab, string> = { diary: 'Diary', calendar: 'Calendar', insights: 'Insights', settings: 'Settings' };

export default function App() {
  const [state, setState]           = useState<AppState>(loadState);
  const [tab, setTab]               = useState<Tab>('diary');
  const [triggerNew, setTriggerNew] = useState(0);
  const [journalView, setJournalView] = useState('list');
  const [locked, setLocked]         = useState(() => hasPin(loadState()));
  const [recover, setRecover]       = useState<null | 'answer' | 'newpin'>(null);
  const [openEntry, setOpenEntry]   = useState<{ id: number; n: number }>();
  const saveWarned = useRef(false);

  const dark = state.theme === 'dark';
  const p    = palette(dark);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch {
      if (!saveWarned.current) {
        saveWarned.current = true;
        alert('Storage is full — your latest changes could not be saved. Remove some photos or make a backup in Settings.');
      }
    }
  }, [state]);

  // Re-lock whenever the app is sent to the background.
  useEffect(() => {
    const pinOn = hasPin(state);
    const onHide = () => { if (document.hidden && pinOn) setLocked(true); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [state]);

  // Migrate a legacy plain-text PIN to a salted hash.
  useEffect(() => {
    if (state.pin && !state.pinHash) pinFields(state.pin, state.pinSalt ?? newSalt()).then(f => setState(s => ({ ...s, ...f })));
  }, [state.pin, state.pinHash, state.pinSalt]);

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.bg);
    document.body.style.background = p.bg;
  }, [dark, p.bg]);

  const onChangeState = useCallback((update: Partial<AppState>) => {
    setState(s => ({ ...s, ...update }));
  }, []);

  const startNew = useCallback(() => { setTab('diary'); setOpenEntry(undefined); setTriggerNew(n => n + 1); }, []);

  const openFromCalendar = useCallback((id: number) => { setTab('diary'); setOpenEntry(o => ({ id, n: (o?.n ?? 0) + 1 })); }, []);

  if (locked && hasPin(state)) {
    return (
      <div style={{ height: '100dvh', maxWidth: 480, margin: '0 auto', background: p.bg }}>
        {recover !== 'newpin' && <PinModal mode="lock" dark={dark} verify={pin => checkPin(state, pin)} onSuccess={() => setLocked(false)}
          onForgot={() => setRecover('answer')} />}
        {recover === 'answer' && (state.recovery?.length ? (
          <RecoveryModal mode="answer" dark={dark} questions={state.recovery.map(r => r.q)}
            onCheck={answers => checkRecovery(state, answers)}
            onVerified={() => setRecover('newpin')} onCancel={() => setRecover(null)} />
        ) : (
          <ConfirmDialog title="No recovery questions" confirmLabel="Erase everything"
            message="Recovery questions were never set for this PIN, so it can't be reset. The only way back in is to erase all diary data on this device."
            onConfirm={wipeAllData} onCancel={() => setRecover(null)} />
        ))}
        {recover === 'newpin' && (
          <PinModal mode="set" dark={dark} onCancel={() => setRecover(null)}
            onSuccess={async pin => {
              if (!pin) return;
              const f = await pinFields(pin, state.pinSalt!);
              setState(s => ({ ...s, ...f }));
              setRecover(null); setLocked(false);
            }} />
        )}
      </div>
    );
  }

  const navItem = (id: Tab) => {
    const active = tab === id;
    const col = active ? ACCENT : p.faint;
    return (
      <button key={id} onClick={() => { setTab(id); setOpenEntry(undefined); }} aria-label={NAV_LABELS[id]} aria-current={active ? 'page' : undefined}
        style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
                 background: 'none', border: 'none', cursor: 'pointer', padding: '8px 0', WebkitTapHighlightColor: 'transparent' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth={active ? 2.2 : 1.8}
          strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'stroke 0.2s' }}>
          {NAV_ICONS[id]}
        </svg>
        <span style={{ fontSize: 10.5, letterSpacing: 0.2, color: active ? ACCENT : p.sub, fontWeight: active ? 700 : 500 }}>{NAV_LABELS[id]}</span>
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: p.bg, maxWidth: 480, margin: '0 auto', position: 'relative', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'diary' && (
          <JournalTab
            state={state}
            onChangeState={onChangeState}
            onNavigate={() => {}}
            onMenuOpen={() => setTab('settings')}
            triggerNew={triggerNew}
            onViewChange={setJournalView}
            openEntry={openEntry}
          />
        )}
        {tab === 'calendar' && <CalendarTab state={state} onNew={startNew} onOpen={openFromCalendar} />}
        {tab === 'insights' && <InsightsTab state={state} onNew={startNew} />}
        {tab === 'settings' && <SettingsTab state={state} onChangeState={onChangeState} />}
      </div>

      {(tab !== 'diary' || journalView === 'list') && <nav style={{
        position: 'relative', display: 'flex', alignItems: 'center',
        background: dark ? 'rgba(14,14,18,0.96)' : 'rgba(255,255,255,0.96)',
        borderTop: `1px solid ${p.border}`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        height: 'calc(64px + env(safe-area-inset-bottom, 0px))',
        backdropFilter: 'blur(12px)',
      }}>
        {navItem('diary')}
        {navItem('calendar')}
        <div style={{ flex: 1 }} />
        {navItem('insights')}
        {navItem('settings')}

        <button onClick={startNew} aria-label="New entry"
          style={{
            position: 'absolute', bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))', left: '50%', transform: 'translateX(-50%)',
            width: 58, height: 58, borderRadius: '50%', background: ACCENT_GRAD,
            border: `4px solid ${p.bg}`, cursor: 'pointer', zIndex: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(124,58,237,0.45)', WebkitTapHighlightColor: 'transparent',
          }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </nav>}
    </div>
  );
}
