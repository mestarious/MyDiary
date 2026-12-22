import { expect, it } from 'vitest';
import { checkWriting, isDark, neighbour, tap, touches, type Book, type Field } from './planner';

const f = (id: string, type: Field['type'], group?: string, value?: number): Field => ({ id, label: id, type, group, value, x: 0, y: 0, w: 1, h: 1 });
const fields = [f('done', 'tick'), ...[1, 2, 3].map(n => f(`star-${n}`, 'rate', 'star', n)), ...[1, 2].map(n => f(`mood-${n}`, 'pick', 'mood', n))];
const on = (...ids: string[]) => (id: string) => ids.includes(id);

it('ticks, picks and rates', () => {
  expect(tap(fields, fields[0], on())).toEqual({ done: true });
  expect(tap(fields, fields[0], on('done'))).toEqual({ done: false });
  expect(tap(fields, fields[2], on())).toEqual({ 'star-1': true, 'star-2': true, 'star-3': false });
  expect(tap(fields, fields[1], on('star-1', 'star-2'))).toEqual({ 'star-1': true, 'star-2': false, 'star-3': false });
  expect(tap(fields, fields[2], on('star-1', 'star-2'))).toEqual({ 'star-1': false, 'star-2': false, 'star-3': false });
  expect(tap(fields, fields[5], on('mood-1'))).toEqual({ 'mood-1': false, 'mood-2': true });
  expect(tap(fields, fields[4], on('mood-1'))).toEqual({ 'mood-1': false, 'mood-2': false });
});

it('finds the next page, overlaps and dark pages', () => {
  const book = { pages: [{ id: 'cover' }, { id: 'a' }] } as Book;
  expect(neighbour(book, 'cover', 1)).toEqual('a');
  expect(neighbour(book, 'cover', -1)).toEqual(undefined);
  expect(neighbour(book, 'a', 1)).toEqual(undefined);
  expect(neighbour({ single: true } as Book, '9', 1)).toEqual('10');
  expect(neighbour({ single: true } as Book, '1', -1)).toEqual(undefined);
  expect(touches({ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.4, y: 0.4, w: 0.2, h: 0.2 })).toEqual(true);
  expect(touches({ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.2, h: 0.2 })).toEqual(false);
  expect(isDark('#3A3128')).toEqual(false);
  expect(isDark('#F3EEFF')).toEqual(true);
});

it('accepts whole writing from a backup and nothing else', () => {
  const all = { 'daily/1': { task: 'Milk', done: true } };
  expect(checkWriting(all)).toEqual(all);
  expect(checkWriting(undefined)).toEqual({});
  for (const bad of [null, [], 'x', { 'no-page': {} }, { 'daily/1': null }, { 'daily/1': { task: 5 } }]) expect(() => checkWriting(bad)).toThrow();
});
