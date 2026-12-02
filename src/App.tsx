import { useCallback, useEffect, useState } from 'react';
import { JournalTab, type JournalRequest } from './components/JournalTab';
import { CalendarTab } from './components/CalendarTab';
import { InsightsTab } from './components/InsightsTab';
import { SettingsTab } from './components/SettingsTab';
import { PinModal } from './components/PinModal';
import { PassphraseForm } from './components/PassphraseForm';
import { useDiary } from './state/useDiary';
import { entryDay, localDay } from './utils/diaryDates';

const TABS = [
  { id: 'diary', label: 'Diary', icon: '📖' },
  { id: 'calendar', label: 'Calendar', icon: '📅' },
  { id: 'insights', label: 'Insights', icon: '💡' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
] as const;

type Tab = typeof TABS[number]['id'];

export default function App() {
  const diary = useDiary();
  const { screen } = diary;
  const [tab, setTab] = useState<Tab>('diary');
  const [writing, setWriting] = useState(false);
  const [request, setRequest] = useState<JournalRequest | null>(null);
  const [legacyVerified, setLegacyVerified] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const clearRequest = useCallback(() => setRequest(null), []);

  useEffect(() => {
    function tick() { setNow(new Date()); }
    const timer = window.setInterval(tick, 15_000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
    };
  }, []);

  function openDiary(next: JournalRequest) {
    setTab('diary');
    setRequest(next);
  }

  if (screen.kind !== 'open') {
    if (screen.kind === 'legacy' && !legacyVerified) {
      return <PinModal mode="lock" dark={screen.diary.state.theme === 'dark'} currentPin={screen.diary.pin}
        onSuccess={() => setLegacyVerified(true)} />;
    }
    return (
      <main className="diary-gate" data-theme="dark">
        {screen.kind === 'loading' && <p role="status">Opening MyDiary…</p>}
        {screen.kind === 'error' && <>
          <p role="alert">{screen.message}</p>
          <button className="primary" onClick={() => window.location.reload()}>Try again</button>
        </>}
        {screen.kind === 'legacy' && <>
          <h1>Upgrade your diary lock</h1>
          <p>Set a passphrase to encrypt your existing entries and attachments.</p>
          <PassphraseForm mode="set" onSubmit={async (_, next) => {
            if (next) await diary.upgrade(screen.diary.state, next);
          }} />
        </>}
        {screen.kind === 'locked' && <>
          <h1>MyDiary is locked</h1>
          <PassphraseForm mode="unlock" onSubmit={diary.unlock} />
        </>}
      </main>
    );
  }

  const { state, protection } = screen.session;
  const dark = state.theme === 'dark';
  const today = localDay(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const reminderDue = state.reminderTime && clock >= state.reminderTime &&
    state.reminderDismissedOn !== today && !state.journalEntries.some(entry => entryDay(entry) === today);

  function navButton(item: typeof TABS[number]) {
    return (
      <button key={item.id} className="diary-tab" aria-current={tab === item.id ? 'page' : undefined}
        onClick={() => { clearRequest(); setTab(item.id); }}>
        <span aria-hidden="true">{item.icon}</span>{item.label}
      </button>
    );
  }

  return (
    <div className="diary-app" data-theme={dark ? 'dark' : 'light'}>
      {diary.error && !writing && <div className="diary-banner" role="alert">
        <span>{diary.error}</span>
        <button onClick={diary.dismissError}>Dismiss</button>
      </div>}
      {reminderDue && tab === 'diary' && !writing && <div className="diary-banner">
        <span>Time to write a diary entry.</span>
        <button onClick={() => openDiary({ kind: 'new' })}>Write an entry</button>
        <button onClick={() => { void diary.update({ reminderDismissedOn: today }); }}>Dismiss</button>
      </div>}
      <div className="diary-content">
        {tab === 'diary' && <JournalTab state={state} onChangeState={diary.update} request={request} onRequestHandled={clearRequest}
          onWritingChange={setWriting} storageError={diary.error} />}
        {tab === 'calendar' && <CalendarTab state={state} onTemplates={() => openDiary({ kind: 'templates' })}
          onEntry={id => openDiary({ kind: 'entry', id })} />}
        {tab === 'insights' && <InsightsTab state={state} onTemplates={() => openDiary({ kind: 'templates' })} />}
        {tab === 'settings' && <SettingsTab state={state} diary={diary} protectedDiary={Boolean(protection)} />}
      </div>
      <nav className="diary-nav" aria-label="Main navigation" inert={writing}>
        {TABS.slice(0, 2).map(navButton)}
        <div className="diary-create-slot">
          <button className="diary-create" aria-label="New journal entry" onClick={() => openDiary({ kind: 'new' })}>+</button>
        </div>
        {TABS.slice(2).map(navButton)}
      </nav>
    </div>
  );
}
