import { describe, expect, it } from 'vitest';
import { buildBackup, imageKeys, parseBackup } from '../src/backup';
import { defaultState } from '../src/state/defaultState';
import type { AppState, JournalEntry } from '../src/types';

const entry = (over: Partial<JournalEntry> = {}): JournalEntry => ({
  id: 1, title: 'Day one', body: 'Hello', tags: [], isFavorite: false, isDraft: false, wordCount: 1,
  createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z', ...over,
});

const state: AppState = {
  ...defaultState,
  journalEntries: [entry({ images: ['idb:abc-1', 'idb:abc-2'] }), entry({ id: 2, voiceNoteId: 99 })],
  pinHash: 'h', pinSalt: 's', recovery: [{ q: 'q', hash: 'x' }],
};

describe('backup', () => {
  it('never writes the PIN or recovery data', () => {
    const b = buildBackup(state, {}, {}, {});
    expect(b).not.toHaveProperty('pinHash');
    expect(b).not.toHaveProperty('pinSalt');
    expect(b).not.toHaveProperty('recovery');
  });

  it('round-trips entries, voice notes, photos and planner pages', () => {
    const voice = { '99': 'data:audio/webm;base64,AAAA' };
    const images = { 'abc-1': 'data:image/jpeg;base64,BBBB', 'abc-2': 'data:image/jpeg;base64,CCCC' };
    const planners = { 'daily/1': { task: 'Milk', done: true } };
    const back = parseBackup(JSON.stringify(buildBackup(state, voice, images, planners)));
    expect(back.data.journalEntries).toEqual(state.journalEntries);
    expect(back.voice).toEqual(voice);
    expect(back.images).toEqual(images);
    expect(back.planners).toEqual(planners);
    expect(back.data).not.toHaveProperty('planners');
    expect(back.data).not.toHaveProperty('voiceNotes');
    expect(back.data).not.toHaveProperty('images');
  });

  it('ignores PIN data in an old backup, so restoring keeps the current PIN', () => {
    const old = JSON.stringify({ ...state, pin: '1234' });
    const { data } = parseBackup(old);
    for (const k of ['pin', 'pinHash', 'pinSalt', 'recovery']) expect(data).not.toHaveProperty(k);
  });

  it('accepts old backups with photos inside the entries', () => {
    const old = JSON.stringify({ journalEntries: [entry({ images: ['data:image/jpeg;base64,AAAA'] })] });
    expect(parseBackup(old).data.journalEntries[0].images).toEqual(['data:image/jpeg;base64,AAAA']);
  });

  it('rejects files that are not a MyDiary backup', () => {
    expect(() => parseBackup('{}')).toThrow();
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup(JSON.stringify({ journalEntries: [{ id: 'x' }] }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ journalEntries: [], images: { 'a': 'javascript:alert(1)' } }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ journalEntries: [], planners: { 'daily/1': 5 } }))).toThrow();
  });

  it('lists each stored photo once', () => {
    const s = { journalEntries: [entry({ images: ['idb:a', 'idb:b'] }), entry({ id: 2, images: ['idb:a', 'data:image/png;base64,AA'] })] };
    expect(imageKeys(s)).toEqual(['a', 'b']);
  });
});
