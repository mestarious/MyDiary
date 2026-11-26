import { TodoItem } from '../types';

export async function scheduleTodoReminder(_todo: TodoItem): Promise<number | undefined> {
  return undefined;
}

export async function cancelTodoReminder(_todo: TodoItem): Promise<void> {}
