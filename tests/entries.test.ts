import { describe, expect, it } from 'vitest';
import { hasContent } from '../src/entry';
import { moveImagesToDb } from '../src/utils/imageStorage';
import type { JournalEntry } from '../src/types';

const entry = (over: Partial<JournalEntry> = {}): JournalEntry => ({
  id: 1, title: '', body: '', tags: [], isFavorite: false, isDraft: true, wordCount: 0,
  createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z', ...over,
});
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('hasContent', () => {
  it('saves entries with only a title, only photos or only a voice note', () => {
    expect(hasContent(entry())).toBe(false);
    expect(hasContent(entry({ body: '   ' }))).toBe(false);
    expect(hasContent(entry({ title: 'Trip' }))).toBe(true);
    expect(hasContent(entry({ images: ['idb:x'] }))).toBe(true);
    expect(hasContent(entry({ voiceNoteId: 5 }))).toBe(true);
    expect(hasContent(entry({ body: 'hi' }))).toBe(true);
  });
});

describe('moveImagesToDb', () => {
  it('replaces inline photos with stored refs', async () => {
    let n = 0;
    const out = await moveImagesToDb([entry({ images: [PNG, 'idb:old'] }), entry({ id: 2 })], async () => `idb:new${++n}`);
    expect(out[0].images).toEqual(['idb:new1', 'idb:old']);
    expect(out[1]).toEqual(entry({ id: 2 }));
  });

  it('keeps a photo inline when saving it fails, never drops it', async () => {
    const out = await moveImagesToDb([entry({ images: [PNG] })], async () => { throw new Error('full'); });
    expect(out[0].images).toEqual([PNG]);
  });

  it('returns the same list when there is nothing to move', async () => {
    const list = [entry({ images: ['idb:a'] })];
    expect(await moveImagesToDb(list, async () => 'x')).toBe(list);
  });
});
