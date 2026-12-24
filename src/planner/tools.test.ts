import { expect, it } from 'vitest';
import { wrap } from './draw';
import { faceOf, fitWidth, isRtl, readLook, type Drawn } from './look';
import { fileName, makePdf } from './pdf';

it('makes a PDF whose table points at every object', async () => {
  const shot = (width: number, height: number) => ({ jpeg: new Blob([new Uint8Array([255, 216, 255, 217])]), width, height });
  const text = new TextDecoder('latin1').decode(await makePdf([shot(1500, 2121), shot(2121, 1500)], 'a4').arrayBuffer());
  const table = Number(text.match(/startxref\n(\d+)/)![1]);
  expect(text.slice(table, table + 4)).toEqual('xref');
  const starts = [...text.slice(table).matchAll(/(\d{10}) 00000 n/g)].map(m => Number(m[1]));
  expect(starts.length).toEqual(8);
  starts.forEach((at, i) => expect(text.slice(at).startsWith(`${i + 1} 0 obj`)).toEqual(true));
  // The wide page lies on its side.
  expect(text.match(/MediaBox \[[^\]]+\]/g)).toEqual(['MediaBox [0 0 595.28 841.89]', 'MediaBox [0 0 841.89 595.28]']);
});

it('names files so any phone takes them', () => {
  expect(fileName('Week 1/2: "plan"?')).toEqual('Week 1 2 plan.pdf');
  expect(fileName('روزانہ منصوبہ')).toEqual('روزانہ منصوبہ.pdf');
  expect(fileName(' / ')).toEqual('Planner page.pdf');
});

it('breaks lines at spaces, and long words anywhere', () => {
  const at = (n: number, text: string) => wrap(text, n, s => s.length).map(l => l.trimEnd());
  expect(at(10, 'call mom at six\n\ndone')).toEqual(['call mom', 'at six', '', 'done']);
  expect(at(4, 'abcdefghij k')).toEqual(['abcd', 'efgh', 'ij k']);
  expect(at(4, '')).toEqual(['']);
});

it('fits a page and tells which way writing runs', () => {
  expect([fitWidth('width', 400, 800, 0.7), fitWidth('page', 800, 400, 0.7), fitWidth('fill', 400, 800, 0.7)].map(Math.round)).toEqual([400, 280, 560]);
  expect(['Gym', '1. سیر', '25 Dec', 'Gym سیر', ''].map(isRtl)).toEqual([false, true, false, false, false]);
});

it('reads damaged settings as the plain ones, and keeps English print out of Arabic fonts', () => {
  expect(readLook('{')).toEqual(readLook(null));
  expect(readLook('{"size":1.2}', { font: 'Lora' })).toEqual({ ...readLook(null), size: 1.2 });
  expect(readLook(null, { font: 'Lora' }).font).toEqual('Lora');
  const look: Drawn = { ...readLook(null), font: 'Amiri', words: true, scale: 1, arabic: true };
  expect([faceOf(look, 'Today'), faceOf(look, 'آج'), faceOf({ ...look, arabic: false }, 'Today'), faceOf({ ...look, words: false }, 'آج')]).toEqual(['', 'Amiri', 'Amiri', '']);
});
