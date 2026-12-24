// Planners live in the public Assets repo. What has been opened is kept on the
// phone so it works offline; what people write never leaves the phone.

// HEAD follows the repo's default branch, whatever it is called.
const BASE = 'https://raw.githubusercontent.com/mestarious/Assets-/HEAD/';
/** The name each app has in the Assets lists. */
export type AppId = 'mydiary' | 'planning360';

/** x, y, w, h and lineHeight are fractions of the page. */
interface Box { x: number; y: number; w: number; h: number }
export interface Link extends Box { to: string; label: string }
export interface Field extends Box {
  id: string; label: string; type: 'text' | 'date' | 'area' | 'tick' | 'pick' | 'rate';
  lineHeight?: number; group?: string; value?: number; rot?: number;
  /** The colour it turns when tapped; the page's mark colour if missing. */
  tint?: string;
  /** Printed grey; tapping it lays this coloured sticker in the same box. */
  emoji?: string;
}
/** A printed word that can be retyped. size, gap and room (how much wider it may grow) are fractions of the page too. */
export interface Word extends Box {
  id: string; text: string; size: number; font: string; weight: number; color: string;
  align: 'start' | 'middle' | 'end'; room: number; italic?: boolean; gap?: number; rot?: number;
  /** Only asks for a picture, so it goes once there is one. */
  hint?: boolean;
}
/** over: a word is printed across it, so the blank page still shows the drawing. */
export interface Picture extends Box { id: string; over?: boolean }
/** What can be changed on a printed page. blank is the same page without its words; looks are the outlines of what is tapped, by group. */
export interface Print { blank?: Asset; words: Word[]; pictures: Picture[]; looks: Record<string, string> }
export interface Asset { file: string; sha256: string }
export type Writing = Record<string, string | boolean>;
export interface Page extends Asset {
  id: string; title: string; nav: boolean; layout: string; links: Link[]; print: string; values?: Record<string, string>;
}
export interface Book {
  id: string; name: string; width: number; height: number; ink: string; mark: string; start: string;
  nav: Link[]; layouts: Record<string, Field[]>; prints: Record<string, Print>; pages: Page[];
  /** A designed page used again and again: its page ids are '1', '2', '3'… */
  single?: boolean;
}
export interface Entry { id: string; name: string; cover: Asset; category: string; vip?: boolean; open: () => Promise<Book> }

// ── Storage ─────────────────────────────────────────────────────────────
// IndexedDB, not localStorage: a full year of writing would crowd out the app's own data.
let opening: Promise<IDBDatabase> | undefined;
const db = () => (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('planner', 1);
  req.onupgradeneeded = () => { req.result.createObjectStore('files'); req.result.createObjectStore('writing'); };
  req.onsuccess = () => {
    // Lets the app delete everything while this is open.
    req.result.onversionchange = () => { req.result.close(); opening = undefined; };
    resolve(req.result);
  };
  req.onerror = () => { opening = undefined; reject(req.error); };
}));

async function run<T>(store: 'files' | 'writing', mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const tx = (await db()).transaction(store, mode);
  return new Promise((resolve, reject) => {
    const req = work(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result as T);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const loadWriting = async (book: string, page: string): Promise<Writing> =>
  (await run<Writing | undefined>('writing', 'readonly', s => s.get(`${book}/${page}`))) ?? {};
export const saveWriting = (book: string, page: string, writing: Writing) =>
  run('writing', 'readwrite', s => s.put(writing, `${book}/${page}`));
export const clearWriting = () => run('writing', 'readwrite', s => { s.clear(); });

export async function exportWriting(): Promise<Record<string, Writing>> {
  // Keys and values in one transaction: with two, a save in between would pair writing with the wrong page.
  let keys: IDBRequest<IDBValidKey[]> | undefined;
  const all = await run<Writing[]>('writing', 'readonly', s => { keys = s.getAllKeys(); return s.getAll(); });
  return Object.fromEntries(keys!.result.map((k, i) => [String(k), all[i]]));
}
/** Reads writing out of a backup file. Throws if any of it is damaged; an older backup simply has none. */
export function checkWriting(all: unknown = {}): Record<string, Writing> {
  const isMap = (x: unknown): x is object => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!isMap(all) || !Object.entries(all).every(([k, page]) => /^[\w-]+\/[\w-]+$/.test(k) && isMap(page)
    && Object.values(page).every(v => typeof v === 'string' || typeof v === 'boolean'))) throw new Error('Damaged planner writing');
  return all as Record<string, Writing>;
}
export const importWriting = (all: Record<string, Writing>) =>
  run('writing', 'readwrite', s => { for (const [k, v] of Object.entries(all)) s.put(v, k); });

// ── Downloads ───────────────────────────────────────────────────────────
async function download(file: string): Promise<Response> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30000);
  try {
    const res = await fetch(BASE + file, { cache: 'no-cache', signal: stop.signal });
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    return new Response(await res.blob());
  } finally { clearTimeout(timer); }
}

/** The newest list, or the last one seen when offline. */
async function list(file: string): Promise<any> {
  try {
    const data = await (await download(file)).json();
    await run('files', 'readwrite', s => s.put(data, file)).catch(() => {});
    return data;
  } catch (e) {
    const old = await run<any>('files', 'readonly', s => s.get(file)).catch(() => undefined);
    if (old) return old;
    throw e;
  }
}

/** A file, downloaded once and kept under its hash.
 *  shortcut: replaced versions stay on the phone, clean up if planners start changing often. */
export async function asset({ file, sha256 }: Asset): Promise<Blob> {
  const key = sha256 || file;
  const saved = await run<Blob | undefined>('files', 'readonly', s => s.get(key)).catch(() => undefined);
  if (saved) return saved;
  const blob = await (await download(file)).blob();
  if (sha256) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
    if (Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') !== sha256) throw new Error(`${file}: damaged download`);
  }
  await run('files', 'readwrite', s => s.put(blob, key)).catch(() => {});
  return blob;
}

/** Does the work once per key, and again only if it failed. */
const once = <T,>(work: (key: string) => Promise<T>) => {
  const all = new Map<string, Promise<T>>();
  return (key: string) => {
    if (!all.has(key)) all.set(key, work(key).catch(e => { all.delete(key); throw e; }));
    return all.get(key)!;
  };
};

/** Gets the fonts a page's printed words use, so a retyped word looks like the ones around it. */
const fontList = once((file) => list(file));
const font = once(async (family) => {
  const { fonts } = await fontList('planner/fonts.json');
  await Promise.all(fonts.filter((f: any) => f.family === family).map(async (f: any) => {
    const face = new FontFace(`planner ${family}`, await (await asset(f)).arrayBuffer(), { weight: String(f.weight), style: f.style });
    document.fonts.add(await face.load());
  }));
});
export const loadFonts = (names: string[]) =>
  Promise.all([...new Set(names)].map(f => font(f).catch(e => console.error('Planner fonts:', e))));

/** A font people can pick for what they type. It may be cut up by script, so only what is typed is shown in each part. */
export interface TypeFont {
  family: string; arabic?: boolean; pashto?: boolean;
  /** Written this much smaller, so tall letters stay on their line. */
  scale?: number;
  files: (Asset & { weight: number; range: string })[];
}
export interface FontGroup { name: string; ar: string; fonts: TypeFont[] }
const typeFonts = once((file) => list(file));
export const loadFontGroups = async (): Promise<FontGroup[]> => (await typeFonts('planner/writing-fonts.json')).groups;
const add = async (name: string, f: TypeFont['files'][number]) => {
  const face = new FontFace(name, await (await asset(f)).arrayBuffer(), { weight: String(f.weight), unicodeRange: f.range });
  document.fonts.add(await face.load());
};
/** Gets a font for typing and answers with it; asking again costs nothing. Fails when it was never downloaded and there is no internet. */
export const loadTypeFont = once(async (family) => {
  const font = (await loadFontGroups()).flatMap(g => g.fonts).find(f => f.family === family);
  if (!font) throw new Error(`${family}: not in the list`);
  await Promise.all(font.files.map(f => add(`write ${family}`, f)));
  return font;
});
/** Only the part needed to show the font's own name in the list. */
const samples = new Map<string, Promise<void>>();
export const loadSample = (font: TypeFont) => {
  const file = font.files.find(f => f.weight === 400 && f.file.includes('-arabic-') === !!font.arabic && !f.file.includes('-latin-ext-'))!;
  if (!samples.has(font.family)) samples.set(font.family, add(`sample ${font.family}`, file).catch(e => { samples.delete(font.family); throw e; }));
  return samples.get(font.family)!;
};

/** The address of a sticker, by its code in planner/emoji.json. */
export const sticker = once(async (code) => URL.createObjectURL(await asset({ file: `planner/emoji/${code}.webp`, sha256: '' })));
export const loadStickers = async (): Promise<{ name: string; emoji: string[] }[]> => (await list('planner/emoji.json')).groups;
/** Stickers put on a picture are saved as this and their code; photos are saved as data addresses. */
export const STICKER = 'emoji:';

/** A photo from the phone, made small enough to keep with the page's writing. */
export async function shrink(photo: Blob, longest = 1200): Promise<string> {
  const url = URL.createObjectURL(photo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, longest / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.85);
  } finally { URL.revokeObjectURL(url); }
}

export const touches = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export async function loadShelf(app: AppId): Promise<{ books: Entry[]; singles: Entry[] }> {
  const [{ books }, { pages, width, height }] = await Promise.all([list('planner/books.json'), list('planner/pages.json')]);
  const ours = (x: any) => x.apps.includes(app);
  // The small pictures have no hash of their own, so the address changes when the design does.
  const shown = (x: any) => ({
    id: x.id, name: x.name, category: x.category, vip: x.vip, cover: { file: `${x.thumb ?? x.cover ?? x.file}?v=${x.sha256.slice(0, 8)}`, sha256: '' },
  });
  return {
    books: books.filter(ours).map((b: any) => ({ ...shown(b), open: async () => JSON.parse(await (await asset(b)).text()) })),
    singles: pages.filter(ours).map((p: any) => ({
      ...shown(p),
      open: async () => ({ ...p, width, height, single: true, start: await lastCopy(p.id), nav: [], layouts: { page: p.fields }, prints: { page: p }, pages: [] }),
    })),
  };
}

/** The newest page of a single design that has writing on it. */
async function lastCopy(id: string): Promise<string> {
  const keys = await run<IDBValidKey[]>('writing', 'readonly', s => s.getAllKeys());
  return String(Math.max(1, ...keys.map(String).filter(k => k.startsWith(`${id}/`)).map(k => Number(k.slice(id.length + 1)))));
}

/** The pages of a planner with something on them, in reading order. */
export async function writtenPages(id: string, book: Book): Promise<string[]> {
  let keys: IDBRequest<IDBValidKey[]> | undefined;
  const ours = IDBKeyRange.bound(`${id}/`, `${id}/\uffff`);
  const all = await run<Writing[]>('writing', 'readonly', s => { keys = s.getAllKeys(ours); return s.getAll(ours); });
  const used = keys!.result.map(k => String(k).slice(id.length + 1)).filter((_, i) => Object.values(all[i]).some(v => v !== '' && v !== false));
  return book.single ? used.sort((x, y) => Number(x) - Number(y)) : book.pages.map(p => p.id).filter(p => used.includes(p));
}

export const pageOf = (book: Book, id: string): Page | undefined => book.single
  ? { ...(book as any), id, title: book.name, nav: false, layout: 'page', print: 'page', links: [] }
  : book.pages.find(p => p.id === id);

/** The page a swipe opens: pages are in reading order, and a single design always has a next blank copy. */
export function neighbour(book: Book, id: string, step: 1 | -1): string | undefined {
  if (book.single) return Number(id) + step >= 1 ? String(Number(id) + step) : undefined;
  return book.pages[book.pages.findIndex(p => p.id === id) + step]?.id;
}

/** What changes when a tick, pick or rate field is tapped. */
export function tap(fields: Field[], f: Field, on: (id: string) => boolean): Writing {
  if (f.type === 'tick') return { [f.id]: !on(f.id) };
  const group = fields.filter(g => g.group === f.group && g.type === f.type);
  // Tapping the current answer again clears it.
  const top = Math.max(0, ...group.filter(g => on(g.id)).map(g => g.value!));
  const next = f.value === top ? 0 : f.value!;
  return Object.fromEntries(group.map(g => [g.id, f.type === 'pick' ? g.value === next : g.value! <= next]));
}

/** Whether a page is dark, from its #rrggbb writing colour. */
export const isDark = (ink: string) => [1, 3, 5].reduce((n, i) => n + parseInt(ink.slice(i, i + 2), 16), 0) > 450;
