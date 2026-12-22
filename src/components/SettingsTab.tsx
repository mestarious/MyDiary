import React, { useRef, useState } from 'react';
import { AppState } from '../types';
import { localYmd } from '../utils';
import { ACCENT, palette } from '../theme';
import { PinModal } from './PinModal';
import { ConfirmDialog } from './ConfirmDialog';
import { RecoveryModal } from './RecoveryModal';
import { hasPin, checkPinGuarded, pinFields, hashRecovery, newSalt, clearedPin, wipeAllData } from '../security';
import { getAudioBlob, saveAudio } from '../utils/audioStorage';
import { getImageBlob, saveImage, blobToDataUrl, dataUrlToBlob, moveImagesToDb, IMG_PREFIX } from '../utils/imageStorage';
import { buildBackup, parseBackup, imageKeys, type ParsedBackup } from '../backup';
import { exportWriting, importWriting } from '../planner/planner';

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
  const [pendingRestore, setPendingRestore] = useState<ParsedBackup | null>(null);
  const [pendingPin, setPendingPin]     = useState<string | null>(null);
  const [recoveryEdit, setRecoveryEdit] = useState(false);
  const pinOn = hasPin(state);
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

  async function exportBackup() {
    let planners;
    try { planners = await exportWriting(); }
    catch { alert("Your planner pages couldn't be read, so no backup was made. Close the app, open it and try again."); return; }
    const voiceNotes: Record<string, string> = {};
    for (const e of state.journalEntries || []) {
      if (e.voiceNoteId == null) continue;
      const b = await getAudioBlob(e.voiceNoteId).catch(() => null);
      if (b) voiceNotes[e.voiceNoteId] = await blobToDataUrl(b);
    }
    const images: Record<string, string> = {};
    for (const key of imageKeys(state)) {
      const b = await getImageBlob(IMG_PREFIX + key).catch(() => null);
      if (b) images[key] = await blobToDataUrl(b);
    }
    const name = `my-diary-360-backup-${localYmd()}.json`;
    const blob = new Blob([JSON.stringify(buildBackup(state, voiceNotes, images, planners))], { type: 'application/json' });
    // Share sheet first (lets the user save to Drive, Files, etc.), plain download otherwise.
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'My Diary 360 backup' }); return; }
      catch (err) { if ((err as Error)?.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function onRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPendingRestore(parseBackup(await file.text()));
    } catch {
      alert("That file isn't a valid My Diary 360 backup.");
    }
  }

  async function restore() {
    const { data, voice, images, planners } = pendingRestore!;
    setPendingRestore(null);
    let failed = false;
    for (const [id, url] of Object.entries(voice)) {
      try { await saveAudio(Number(id), await dataUrlToBlob(url)); } catch { failed = true; }
    }
    for (const [key, url] of Object.entries(images)) {
      try { await saveImage(await dataUrlToBlob(url), key); } catch { failed = true; }
    }
    try { await importWriting(planners); } catch { failed = true; }
    // Backups from older versions carry photos inline; move them out of localStorage first.
    const journalEntries = await moveImagesToDb(data.journalEntries);
    if (failed) alert('Some voice notes, photos or planner pages could not be restored. Your entries were still restored.');
    onChangeState({ ...data, journalEntries });
  }

  async function savePinWithRecovery(pin: string, items: { q: string; answer: string }[]) {
    const salt = newSalt();
    onChangeState({ ...(await pinFields(pin, salt)), recovery: await hashRecovery(salt, items) });
    setPendingPin(null);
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
        <Row icon="🔒" tint="rgba(139,92,246,0.18)" label="Passcode lock" value={pinOn ? 'On' : 'Off'}
          onClick={() => setPinScreen(pinOn ? 'change' : 'set')} />
        {pinOn && <Row icon="🛟" tint="rgba(29,158,117,0.18)" label="Recovery questions" value={state.recovery?.length ? 'Set' : 'Not set'}
          onClick={() => setRecoveryEdit(true)} />}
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
        Your diary is stored only on this device.<br />Backups include text, photos, voice notes and planner pages.<br />The internet is used only to download planner designs.<br />
        Backup files aren't locked by your PIN, so keep them somewhere private.
      </div>

      {pinScreen && (
        <PinModal mode={pinScreen} dark={dark} verify={pin => checkPinGuarded(state, pin)}
          onSuccess={async newPin => {
            setPinScreen(null);
            if (newPin === undefined) onChangeState(clearedPin);
            else if (state.recovery?.length && state.pinSalt) onChangeState(await pinFields(newPin, state.pinSalt));
            else setPendingPin(newPin);
          }}
          onCancel={() => setPinScreen(null)} />
      )}

      {pendingPin && (
        <RecoveryModal mode="setup" dark={dark} onCancel={() => setPendingPin(null)}
          onDone={items => savePinWithRecovery(pendingPin, items)} />
      )}

      {recoveryEdit && (
        <RecoveryModal mode="setup" dark={dark} onCancel={() => setRecoveryEdit(false)}
          onDone={async items => {
            const salt = state.pinSalt ?? newSalt();
            onChangeState({ pinSalt: salt, recovery: await hashRecovery(salt, items) });
            setRecoveryEdit(false);
          }} />
      )}

      {pendingRestore && (
        <ConfirmDialog title="Restore backup?" confirmLabel="Restore"
          message={`This replaces your current diary with ${pendingRestore.data.journalEntries.length} entries from the backup, and puts back its planner pages.`}
          onConfirm={restore}
          onCancel={() => setPendingRestore(null)} />
      )}

      {confirmWipe && (
        <ConfirmDialog title="Delete everything?" confirmLabel="Delete all"
          message="All entries, photos, voice notes, planner pages and settings will be permanently erased. Make a backup first if you want to keep them."
          onConfirm={wipeAllData} onCancel={() => setConfirmWipe(false)} />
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
