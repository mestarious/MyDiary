import { useState, type FormEvent } from 'react';
import { MIN_PASSPHRASE_LENGTH } from '../state/diaryStorage';
import { errorMessage } from '../state/useDiary';

interface Props {
  mode: 'unlock' | 'set' | 'change' | 'disable';
  onSubmit: (current: string, next?: string) => Promise<void>;
  onCancel?: () => void;
}

export function PassphraseForm({ mode, onSubmit, onCancel }: Props) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const needsNew = mode === 'set' || mode === 'change';
  const label = { unlock: 'Unlock diary', set: 'Set passphrase', change: 'Change passphrase', disable: 'Remove protection' }[mode];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (needsNew && (next.trim().length < MIN_PASSPHRASE_LENGTH || next !== confirm)) {
      setError(`Use at least ${MIN_PASSPHRASE_LENGTH} characters and enter the same passphrase twice.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSubmit(current, needsNew ? next : undefined);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="diary-form" onSubmit={submit}>
      {mode === 'disable' && <p>Your diary and future backups will be readable without a passphrase.</p>}
      {mode !== 'set' && (
        <label>{mode === 'unlock' ? 'Passphrase' : 'Current passphrase'}
          <input type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} required disabled={busy} />
        </label>
      )}
      {needsNew && <>
        <p>Use a phrase of at least {MIN_PASSPHRASE_LENGTH} characters. Keep it somewhere safe because it is needed to open an encrypted diary or backup.</p>
        <label>New passphrase
          <input type="password" autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} required disabled={busy} />
        </label>
        <label>Confirm new passphrase
          <input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required disabled={busy} />
        </label>
      </>}
      {error && <p role="alert" className="diary-error">{error}</p>}
      <div className="diary-actions">
        {onCancel && <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>}
        <button type="submit" className={mode === 'disable' ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Working…' : label}</button>
      </div>
    </form>
  );
}
