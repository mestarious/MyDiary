export type JournalMood = 'amazing' | 'good' | 'okay' | 'bad' | 'terrible';

export interface JournalEntry {
  id:          number;
  title:       string;
  body:        string;
  mood?:       JournalMood;
  tags:        string[];
  folder?:     string;
  isFavorite:  boolean;
  isDraft:     boolean;
  prompt?:     string;
  wordCount:   number;
  createdAt:   string;
  updatedAt:   string;
  font?:       string;
  bgId?:       string;
  voiceNoteId?:      number;
  voiceDurationSec?: number;
  images?:           string[];
}

export interface AppState {
  journalEntries: JournalEntry[];
  journalFolders: string[];
  theme: 'dark' | 'light';
  journalFont?: string;
  journalBgId?: string;
  name?: string;
  pin?: string;        // legacy plain PIN, migrated to pinHash on launch
  pinHash?: string;
  pinSalt?: string;
  recovery?: { q: string; hash: string }[];
}
