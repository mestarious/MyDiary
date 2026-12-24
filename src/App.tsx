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
import { hasPin, checkPinGuarded, checkRecoveryGuarded, pinFields, newSalt, wipeAllData } from './security';
import { moveImagesToDb } from './utils/imageStorage';
import { useBackHandler } from './hooks/useBackHandler';
import { ACCENT, ACCENT_GRAD, palette } from './theme';
import Planner from './planner/Planner';
import { phoneFullScreen, phonePdf } from './planner/phone';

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
  const [saveFailed, setSaveFailed] = useState(false);
  const [planner, setPlanner]       = useState(false);
  const plannerBack = useRef<(() => boolean) | null>(null);

  const dark = state.theme === 'dark';
  const p    = palette(dark);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }, [state]);

  // Move photos saved inline by older versions (or in an old backup) into
  // IndexedDB, which frees localStorage. Runs again only while some remain.
  const movingImages = useRef(false);
  useEffect(() => {
    if (movingImages.current || !state.journalEntries.some(e => e.images?.some(s => s.startsWith('data:')))) return;
    movingImages.current = true;
    moveImagesToDb(state.journalEntries).then(moved => {
      if (moved === state.journalEntries) return;
      const byId = new Map(moved.map(e => [e.id, e.images]));
      // Merge by id so edits made while photos were moving are kept.
      setState(s => ({ ...s, journalEntries: s.journalEntries.map(e =>
        byId.has(e.id) && e.images?.some(x => x.startsWith('data:')) ? { ...e, images: byId.get(e.id) } : e) }));
    }).finally(() => { movingImages.current = false; });
  }, [state.journalEntries]);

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

  useBackHandler(planner, () => { if (!plannerBack.current?.()) setPlanner(false); });

  // While locked, the phone's Back button must not act on the screens underneath.
  useBackHandler(locked && hasPin(state), () => {});

  const openFromCalendar = useCallback((id: number) => { setTab('diary'); setOpenEntry(o => ({ id, n: (o?.n ?? 0) + 1 })); }, []);

  // The lock screen covers the app instead of replacing it, so an entry being
  // written stays open (and keeps its photos and voice note) while locked.
  const lockScreen = locked && hasPin(state) && (
      <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: p.bg }}>
        {recover !== 'newpin' && <PinModal mode="lock" dark={dark} verify={pin => checkPinGuarded(state, pin)} onSuccess={() => setLocked(false)}
          onForgot={() => setRecover('answer')} />}
        {recover === 'answer' && (state.recovery?.length ? (
          <RecoveryModal mode="answer" dark={dark} questions={state.recovery.map(r => r.q)}
            onCheck={answers => checkRecoveryGuarded(state, answers)}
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
    <>
    {lockScreen}
    <div aria-hidden={lockScreen ? true : undefined} style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: p.bg, maxWidth: 480, margin: '0 auto', position: 'relative', overflow: 'hidden' }}>
      {saveFailed && (
        <div role="alert" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9000, padding: 'calc(10px + env(safe-area-inset-top, 0px)) 16px 10px',
          background: '#B42318', color: '#fff', fontSize: 13, fontWeight: 600, textAlign: 'center', lineHeight: 1.4 }}>
          Your latest changes aren't saved: this phone's storage for the diary is full. Make a backup in Settings, then remove some entries.
        </div>
      )}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'diary' && (
          <JournalTab
            state={state}
            onChangeState={onChangeState}
            onMenuOpen={() => setTab('settings')}
            onPlanner={() => setPlanner(true)}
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
      {planner && <Planner app="mydiary" colors={{ bg: p.bg, ink: p.ink, card: p.card, line: p.border, accent: ACCENT }}
        onClose={() => setPlanner(false)} backRef={plannerBack} pdf={phonePdf} fullScreen={phoneFullScreen} />}
    </div>
    </>
  );
}
