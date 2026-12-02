export interface TodoSubtask {
  id:       number;
  text:     string;
  done:     boolean;
}

export interface TodoItem {
  id:               number;
  text:             string;
  done:             boolean;
  listId:           string;
  priority:         'low' | 'medium' | 'high';
  dueAt?:           string;
  reminderNotifId?: number;
  note?:            string;
  subtasks?:        TodoSubtask[];
  order:            number;
  recurring?:       'none' | 'daily' | 'weekly';
  streak?:          number;
  rewardCoins?:     number;
  createdAt:        string;
  completedAt?:     string;
  lastResetYmd?:    string;
  completedDates?:  string[];
  reminderOn?:      boolean;
  reminderSoundId?: string;
}

export interface TodoList {
  id:    string;
  name:  string;
  emoji?: string;
}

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
  voiceNote?:        { type: string; data: string };
  images?:           string[];
}

export interface AppState {
  journalEntries: JournalEntry[];
  journalFolders: string[];
  todos: TodoItem[];
  todoLists: TodoList[];
  theme: 'dark' | 'light';
  journalFont?: string;
  journalBgId?: string;
  name?: string;
  reminderTime?: string;
  reminderDismissedOn?: string;
}
