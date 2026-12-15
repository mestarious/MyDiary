import React, { useRef, useState } from 'react';
import { AppState } from '../types';
import { defaultState } from '../state/defaultState';
import { localYmd } from '../utils';
import { ACCENT, palette } from '../theme';
import { PinModal } from './PinModal';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  state: AppState;
  onChangeState: (u: Partial<AppState>) => void;
}

type PinScreen = 'set' | 'change' | null;

export const SettingsTab: React.FC<Props> = ({ state, onChangeState }) => {
  const dark = state.theme === 'dark';
  const p = palette(dark);

  const [pinScreen, setPinScreen]       = useState<PinScreen>(null);
  const [nameInput, setNameInput]       = useState('');
  const [showNameEdit, setShowNameEdit] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<AppState | null>(null);
  const [confirmWipe, setConfirmWipe]   = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{ margin: '22px 16px 0' }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: p.sub, letterSpacing: 1, textTransform: 'uppercase', margin: '0 4px 8px' }}>{title}</div>
      <div style={{ background: p.card, border: `1px solid ${p.border}`, borderRadius: 18, overflow: 'hidden' }}>{children}</div>
    </div>
  );

  const Row = ({ icon, tint, label, value, onClick, danger, right, last }: {
    icon: string; tint: string; label: string; value?: string; onClick?: () => void; danger?: boolean; right?: React.ReactNode; last?: boolean;
  }) => (
    <button onClick={onClick} style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '13px 16px', background: 'none', border: 'none',
      borderBottom: last ? 'none' : `1px solid ${p.border}`, cursor: 'pointer', textAlign: 'left', WebkitTapHighlightColor: 'transparent',
    }}>
      <span style={{ width: 34, height: 34, borderRadius: 10, background: tint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0 }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: danger ? '#E24B4A' : p.ink }}>{label}</span>
      {value && <span style={{ fontSize: 14, color: p.sub }}>{value}</span>}
      {right ?? <span style={{ color: p.faint, fontSize: 20, lineHeight: 1 }}>›</span>}
    </button>
  );

  const Toggle = ({ on }: { on: boolean }) => (
    <span style={{ width: 46, height: 28, borderRadius: 14, background: on ? ACCENT : p.cardHi, position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
    </span>
  );

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `my-diary-backup-${localYmd()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function onRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const ok = data && Array.isArray(data.journalEntries) && data.journalEntries.every((x: any) =>
        x && typeof x.id === 'number' && typeof x.createdAt === 'string' && typeof x.body === 'string' && Array.isArray(x.tags));
      if (!ok) throw new Error('invalid backup');
      setPendingRestore({ ...defaultState, ...data, theme: data.theme === 'light' ? 'light' : 'dark' });
    } catch {
      alert("That file isn't a valid My Diary backup.");
    }
  }

  async function wipeAll() {
    localStorage.clear();
    const dbs = await indexedDB.databases?.().catch(() => []) ?? [];
    await Promise.all(dbs.map(d => d.name && new Promise(r => { const q = indexedDB.deleteDatabase(d.name!); q.onsuccess = q.onerror = q.onblocked = r; })));
    location.reload();
  }

  const initial = (state.name || '').trim().charAt(0).toUpperCase() || '✍️';

  return (
    <div style={{ flex: 1, background: p.bg, overflowY: 'auto', paddingBottom: 110 }}>
      <div style={{ padding: '20px 20px 0', fontSize: 26, fontWeight: 800, color: p.ink, letterSpacing: -0.5 }}>Settings</div>

      {/* Profile card */}
      <button onClick={() => { setNameInput(state.name || ''); setShowNameEdit(true); }} style={{
        margin: '16px 16px 0', width: 'calc(100% - 32px)', display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, cursor: 'pointer', textAlign: 'left',
        border: `1px solid ${p.border}`, background: dark ? 'linear-gradient(135deg,#1c1433,#111114)' : 'linear-gradient(135deg,#efe9ff,#f5f5f8)',
      }}>
        <span style={{ width: 52, height: 52, borderRadius: '50%', background: ACCENT, color: '#fff', fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{initial}</span>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontSize: 17, fontWeight: 800, color: p.ink }}>{state.name || 'Add your name'}</span>
          <span style={{ display: 'block', fontSize: 13, color: p.sub, marginTop: 2 }}>{(state.journalEntries || []).length} entries · tap to edit</span>
        </span>
        <span style={{ color: p.faint, fontSize: 20 }}>›</span>
      </button>

      <Section title="Privacy & look">
        <Row icon="🔒" tint="rgba(139,92,246,0.18)" label="Passcode lock" value={state.pin ? 'On' : 'Off'}
          onClick={() => setPinScreen(state.pin ? 'change' : 'set')} />
        <Row icon={dark ? '🌙' : '☀️'} tint="rgba(250,199,117,0.18)" label="Dark mode" last
          onClick={() => onChangeState({ theme: dark ? 'light' : 'dark' })} right={<Toggle on={dark} />} />
      </Section>

      <Section title="My data">
        <Row icon="⬇️" tint="rgba(29,158,117,0.18)" label="Back up to file" onClick={exportBackup} />
        <Row icon="⬆️" tint="rgba(59,130,246,0.18)" label="Restore from file" onClick={() => fileRef.current?.click()} />
        <Row icon="🗑️" tint="rgba(226,75,74,0.15)" label="Delete all data" danger last onClick={() => setConfirmWipe(true)} />
      </Section>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onRestoreFile} />

      <div style={{ textAlign: 'center', fontSize: 12, color: p.faint, margin: '24px 24px 0', lineHeight: 1.5 }}>
        Your diary is stored only on this device.<br />Backups include text and photos, not voice notes.
      </div>

      {pinScreen && (
        <PinModal mode={pinScreen} dark={dark} currentPin={state.pin}
          onSuccess={newPin => { onChangeState({ pin: newPin }); setPinScreen(null); }}
          onCancel={() => setPinScreen(null)} />
      )}

      {pendingRestore && (
        <ConfirmDialog title="Restore backup?" confirmLabel="Restore"
          message={`This replaces your current diary with ${pendingRestore.journalEntries.length} entries from the backup.`}
          onConfirm={() => { onChangeState(pendingRestore); setPendingRestore(null); }}
          onCancel={() => setPendingRestore(null)} />
      )}

      {confirmWipe && (
        <ConfirmDialog title="Delete everything?" confirmLabel="Delete all"
          message="All entries, photos, voice notes and settings will be permanently erased. Make a backup first if you want to keep them."
          onConfirm={wipeAll} onCancel={() => setConfirmWipe(false)} />
      )}

      {showNameEdit && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          onClick={() => setShowNameEdit(false)}>
          <form onClick={e => e.stopPropagation()}
            onSubmit={e => { e.preventDefault(); onChangeState({ name: nameInput.trim() }); setShowNameEdit(false); }}
            style={{ width: '100%', maxWidth: 480, background: p.card, borderRadius: '24px 24px 0 0', padding: '20px 20px calc(24px + env(safe-area-inset-bottom, 0px))' }}>
            <div style={{ width: 40, height: 4, borderRadius: 2, background: p.border, margin: '0 auto 16px' }} />
            <div style={{ fontSize: 17, fontWeight: 800, color: p.ink, marginBottom: 14 }}>Your name</div>
            <input autoFocus value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="Enter your name" maxLength={40}
              style={{ width: '100%', padding: '13px 14px', borderRadius: 14, fontSize: 16, border: `1.5px solid ${p.border}`, background: p.bg, color: p.ink, outline: 'none' }} />
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button type="button" onClick={() => setShowNameEdit(false)}
                style={{ flex: 1, padding: 13, borderRadius: 14, border: 'none', background: p.cardHi, color: p.ink, fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button type="submit"
                style={{ flex: 1, padding: 13, borderRadius: 14, border: 'none', background: ACCENT, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
