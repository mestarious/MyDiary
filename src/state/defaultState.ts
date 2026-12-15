import { AppState } from '../types';

export const defaultState: AppState = {
  journalEntries: [],
  journalFolders: ['All Entries', 'Personal', 'Work', 'Health', 'Dreams'],
  theme: 'dark',
};
