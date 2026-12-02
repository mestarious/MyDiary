import { useState, type FormEvent } from 'react';
import type { AppState } from '../types';
import { errorMessage, type DiaryController } from '../state/useDiary';
import { DiaryDialog } from './DiaryDialog';
import { PassphraseForm } from './PassphraseForm';

type Panel = 'name' | 'set' | 'change' | 'disable' | 'backup' | 'delete' | 'reminder';

interface Props {
  state: AppState;
  diary: DiaryController;
  protectedDiary: boolean;
}

function Row({ label, icon, onClick, value }: { label: string; icon: string; onClick: () => void; value?: string }) {
  return (
    <button type="button" onClick={onClick} className="settings-row">
      <span aria-hidden="true">{icon}</span>
      <span>{label}</span>
      {value && <span className="settings-value">{value}</span>}
      <span aria-hidden="true" className="settings-arrow">›</span>
    </button>
  );
}

const TITLES: Record<Panel, string> = {
  name: 'Your name', set: 'Protect your diary', change: 'Change passphrase', disable: 'Remove diary protection',
  backup: 'Backup & Restore', delete: 'Delete app data', reminder: 'Daily reminder',
};

export function SettingsTab({ state, diary, protectedDiary }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [value, setValue] = useState('');
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const dark = state.theme === 'dark';

  function open(next: Panel) {
    setValue(next === 'name' ? state.name ?? '' : next === 'reminder' ? state.reminderTime ?? '' : '');
    setFile(undefined);
    setMessage('');
    setFailure('');
    setPanel(next);
  }

  async function perform(action: () => Promise<unknown>, notice?: string) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    setFailure('');
    try {
      await action();
      if (notice) setMessage(notice);
      else setPanel(null);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent, action: () => Promise<unknown>) {
    event.preventDefault();
    void perform(action);
  }

  async function update(patch: Partial<AppState>) {
    if (!await diary.update(patch)) throw new Error('The setting could not be saved. Your previous setting is still active.');
  }

  return (
    <div className="diary-settings">
      <h1>Settings</h1>
      <section aria-label="Personal">
        <h2>Personal</h2>
        <Row label="Your name" icon="👤" value={state.name} onClick={() => open('name')} />
        <Row label="Theme" icon="🎨" value={dark ? 'Dark' : 'Light'}
          onClick={() => void diary.update(latest => ({ theme: latest.theme === 'dark' ? 'light' : 'dark' }))} />
      </section>
      <section aria-label="Privacy">
        <h2>Privacy</h2>
        <Row label={protectedDiary ? 'Change passphrase' : 'Set passphrase'} icon="🔑"
          value={protectedDiary ? 'On' : 'Off'} onClick={() => open(protectedDiary ? 'change' : 'set')} />
        {protectedDiary && <>
          <Row label="Lock now" icon="🔒" onClick={() => void diary.lock()} />
          <Row label="Remove protection" icon="🔓" onClick={() => open('disable')} />
        </>}
      </section>
      <section aria-label="My data">
        <h2>My data</h2>
        <Row label="Backup & Restore" icon="💾" onClick={() => open('backup')} />
        <Row label="Delete app data" icon="🗑️" onClick={() => open('delete')} />
      </section>
      <section aria-label="Reminders">
        <h2>Reminders</h2>
        <Row label="Daily reminder" icon="🔔" value={state.reminderTime ?? 'Off'} onClick={() => open('reminder')} />
      </section>

      {panel && (
        <DiaryDialog title={TITLES[panel]} dark={dark} onClose={() => { if (!busy) setPanel(null); }}>
          {(panel === 'set' || panel === 'change' || panel === 'disable') &&
            <PassphraseForm mode={panel} onCancel={() => setPanel(null)} onSubmit={async (current, next) => {
              setBusy(true);
              try {
                await diary.setPassphrase(current, next);
                setPanel(null);
              } finally {
                setBusy(false);
              }
            }} />}
          {panel === 'name' && (
            <form className="diary-form" onSubmit={event => submit(event, () => update({ name: value.trim() }))}>
              <label>Name<input value={value} onChange={e => setValue(e.target.value)} disabled={busy} /></label>
              <div className="diary-actions">
                <button type="button" disabled={busy} onClick={() => setPanel(null)}>Cancel</button>
                <button className="primary" disabled={busy}>Save</button>
              </div>
            </form>
          )}
          {panel === 'backup' && (
            <form className="diary-form" onSubmit={event => submit(event, async () => {
              if (file) await diary.restoreBackup(file, value);
            })}>
              <p>{protectedDiary ? 'Your backup is encrypted with your current passphrase.' : 'Anyone with your backup file can read its contents.'}</p>
              <div className="diary-actions">
                <button type="button" onClick={() => void perform(diary.exportBackup, 'Backup download started.')} disabled={busy}>
                  Download backup
                </button>
              </div>
              <p>Restoring a backup replaces the diary on this browser with the contents of the selected file.</p>
              <label>Backup file
                <input type="file" accept=".json,application/json" disabled={busy} onChange={e => setFile(e.target.files?.[0])} />
              </label>
              <label>Backup passphrase, if encrypted
                <input type="password" autoComplete="off" value={value} onChange={e => setValue(e.target.value)} disabled={busy} />
              </label>
              <div className="diary-actions">
                <button type="button" disabled={busy} onClick={() => setPanel(null)}>Close</button>
                <button className="danger" disabled={busy || !file}>Replace diary from backup</button>
              </div>
            </form>
          )}
          {panel === 'delete' && (
            <form className="diary-form" onSubmit={event => {
              event.preventDefault();
              if (value === 'DELETE') void perform(diary.deleteData);
            }}>
              <p>This permanently clears entries, attachments, tasks and preferences from this browser. Type DELETE to confirm.</p>
              <label>Confirmation<input value={value} onChange={e => setValue(e.target.value)} disabled={busy} required /></label>
              <div className="diary-actions">
                <button type="button" disabled={busy} onClick={() => setPanel(null)}>Cancel</button>
                <button className="danger" disabled={busy || value !== 'DELETE'}>Delete all diary data</button>
              </div>
            </form>
          )}
          {panel === 'reminder' && (
            <form className="diary-form" onSubmit={event => submit(event, () => update({ reminderTime: value, reminderDismissedOn: undefined }))}>
              <p>The reminder appears inside the app after this time if you have yet to write today.</p>
              <label>Reminder time
                <input type="time" value={value} onChange={e => setValue(e.target.value)} disabled={busy} required />
              </label>
              <div className="diary-actions">
                <button type="button" disabled={busy} onClick={() => setPanel(null)}>Cancel</button>
                {state.reminderTime && <button type="button" disabled={busy} onClick={() => void perform(() => update({ reminderTime: undefined }))}>Turn off</button>}
                <button className="primary" disabled={busy || !value}>Save</button>
              </div>
            </form>
          )}
          {message && <p role="status">{message}</p>}
          {failure && <p className="diary-error" role="alert">{failure}</p>}
        </DiaryDialog>
      )}
    </div>
  );
}
