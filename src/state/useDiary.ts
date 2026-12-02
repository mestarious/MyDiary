import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { defaultState } from './defaultState';
import {
  createDiaryKey, downloadBackup, makeSnapshot, migrateDiary, openSnapshot, readBackup,
  readDiary, readLegacyDiary, removeLegacyState, writeDiary,
  type DiaryKey, type LegacyDiary, type SavedDiary,
} from './diaryStorage';

type Session = { state: AppState; saved: SavedDiary; protection?: DiaryKey };
type Screen = { kind: 'loading' } | { kind: 'error'; message: string } |
  { kind: 'legacy'; diary: LegacyDiary } | { kind: 'locked'; saved: SavedDiary } |
  { kind: 'open'; session: Session };

export type DiaryUpdate = Partial<AppState> | ((state: AppState) => Partial<AppState>);

async function loadDiary(): Promise<Screen> {
  const saved = await readDiary();
  if (saved) {
    removeLegacyState();
    if (saved.snapshot.kind === 'encrypted') return { kind: 'locked', saved };
    const opened = await openSnapshot(saved.snapshot, '');
    return { kind: 'open', session: { ...opened, saved } };
  }
  const legacy = readLegacyDiary();
  if (legacy.pin) return { kind: 'legacy', diary: legacy };
  return { kind: 'open', session: await migrateDiary(legacy.state) };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export function useDiary() {
  const [screen, setScreen] = useState<Screen>({ kind: 'loading' });
  const current = useRef<Screen>(screen);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const initial = useRef<Promise<Screen>>(null);
  const [error, setError] = useState('');

  function show(next: Screen) {
    current.current = next;
    setScreen(next);
  }

  useEffect(() => {
    let active = true;
    initial.current ??= loadDiary();
    initial.current.then(next => {
      if (active) show(next);
    }).catch(error => {
      if (active) show({ kind: 'error', message: errorMessage(error) });
    });
    return () => { active = false; };
  }, []);

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = queue.current.then(operation);
    queue.current = next.catch(() => {});
    return next;
  }

  function session() {
    const latest = current.current;
    if (latest.kind !== 'open') throw new Error('Unlock your diary first.');
    return latest.session;
  }

  async function persist(state: AppState, previous: Session, protection = previous.protection) {
    const saved = await writeDiary(await makeSnapshot(state, protection), previous.saved.revision);
    show({ kind: 'open', session: { state, saved, protection } });
    setError('');
  }

  function update(change: DiaryUpdate) {
    return enqueue(async () => {
      const previous = session();
      const patch = typeof change === 'function' ? change(previous.state) : change;
      await persist({ ...previous.state, ...patch }, previous);
      return true;
    }).catch(error => {
      setError(errorMessage(error));
      return false;
    });
  }

  return {
    screen, error, dismissError: () => setError(''), update,
    unlock: (passphrase: string) => enqueue(async () => {
      const latest = current.current;
      if (latest.kind !== 'locked') return;
      const saved = await readDiary();
      if (!saved || saved.snapshot.kind !== 'encrypted') {
        throw new Error('Diary protection changed in another tab. Reload this page.');
      }
      const opened = await openSnapshot(saved.snapshot, passphrase);
      show({ kind: 'open', session: { ...opened, saved } });
    }),
    upgrade: (state: AppState, passphrase: string) => enqueue(async () => {
      if (current.current.kind !== 'legacy') return;
      show({ kind: 'open', session: await migrateDiary(state, await createDiaryKey(passphrase)) });
    }),
    setPassphrase: (previousPassphrase: string, nextPassphrase?: string) => enqueue(async () => {
      const previous = session();
      if (previous.protection) await openSnapshot(previous.saved.snapshot, previousPassphrase);
      const protection = nextPassphrase === undefined ? undefined : await createDiaryKey(nextPassphrase);
      const saved = await writeDiary(await makeSnapshot(previous.state, protection), previous.saved.revision);
      show({ kind: 'open', session: { ...previous, saved, protection } });
    }),
    lock: () => enqueue(async () => {
      const { saved, protection } = session();
      if (protection) show({ kind: 'locked', saved });
    }),
    exportBackup: () => enqueue(async () => {
      const { saved } = session();
      downloadBackup(saved.snapshot);
    }),
    restoreBackup: (file: File, passphrase: string) => enqueue(async () => {
      const previous = session();
      const backup = await readBackup(file);
      const restored = await openSnapshot(backup, passphrase);
      await persist(restored.state, previous, previous.protection ?? restored.protection);
    }),
    deleteData: () => enqueue(async () => {
      await persist(defaultState, session());
      for (const key of ['journal_bg', 'journal_stats_open', 'journal_bg_sound']) {
        try { localStorage.removeItem(key); } catch {}
      }
    }),
  };
}

export type DiaryController = ReturnType<typeof useDiary>;
