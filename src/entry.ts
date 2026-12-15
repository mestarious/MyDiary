import type { JournalEntry } from './types';

/** An entry is worth saving once it has any of: body, title, photos or a voice note. */
export const hasContent = (e: Pick<JournalEntry, 'body' | 'title' | 'images' | 'voiceNoteId'>) =>
  !!e.body.trim() || !!e.title?.trim() || !!e.images?.length || e.voiceNoteId != null;
