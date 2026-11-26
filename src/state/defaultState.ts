import { AppState } from '../types';

export const defaultState: AppState = {
  journalEntries: [],
  journalFolders: ['All Entries', 'Personal', 'Work', 'Health', 'Dreams'],
  todos: [],
  todoLists: [{ id: 'default', name: 'My Tasks', emoji: '📋' }],
  theme: 'dark',
};
