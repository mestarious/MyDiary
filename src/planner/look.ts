import { useSyncExternalStore } from 'react';

/** How planner pages are shown and saved. One choice for every page, kept on the phone. */
export interface Look {
  /** A family from planner/writing-fonts.json; '' is the page's own handwriting. */
  font: string;
  /** Also use the font for the words printed on the page. */
  words: boolean;
  size: number;
  bold: boolean;
  /** '' is the page's own writing colour. */
  color: string;
  fit: 'width' | 'page' | 'fill';
  /** Pages open in full screen. */
  full: boolean;
  paper: 'a4' | 'letter';
}

export const LOOK_KEY = 'planner_look';
const PLAIN: Look = { font: '', words: false, size: 1, bold: false, color: '', fit: 'width', full: false, paper: 'a4' };
export const SIZES = [0.8, 1, 1.2, 1.35];
export const COLORS = ['', '#1f2937', '#1d4ed8', '#b91c1c', '#15803d', '#7c3aed', '#ffffff'];

export function readLook(raw: string | null, first: Partial<Look> = {}): Look {
  try { return { ...PLAIN, ...(raw === null ? first : JSON.parse(raw)) }; } catch { return PLAIN; }
}

// Shared, so a font picked on one screen is there on the next.
let current: Look | undefined;
const watchers = new Set<() => void>();
const watch = (tell: () => void) => { watchers.add(tell); return () => { watchers.delete(tell); }; };
export function setLook(change: Partial<Look>) {
  current = { ...current!, ...change };
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(current)); } catch (e) { console.error('Planner:', e); }
  watchers.forEach(tell => tell());
}
/** first is what an app starts from when nothing was picked yet. */
export const useLook = (first?: Partial<Look>): Look =>
  useSyncExternalStore(watch, () => (current ??= readLook(localStorage.getItem(LOOK_KEY), first)));

/** What a page is drawn with: size already counts the font's own scale. */
export interface Drawn extends Look { scale: number; arabic: boolean }

/** Strong right-to-left letters: Hebrew, Arabic, Urdu, Pashto. */
const RTL = /^[^A-Za-z\u00c0-\u024f\u0370-\u058f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
export const isRtl = (text: string) => RTL.test(text);

/** The picked font for a printed word, or '' to leave it. Arabic fonts are not made for English words, so those keep their print. */
export const faceOf = (look: Drawn, text: string) => (look.words && (!look.arabic || isRtl(text)) ? look.font : '');

/** The typed text's CSS font families and weight, on the screen and in the PDF. */
export const handOf = (look: Look) => `${look.font && `"write ${look.font}", `}"planner Caveat", cursive`;
export const weightOf = (look: Look) => (look.bold ? 700 : look.font ? 400 : 600);

/** The width a page is shown at before zooming, in a space of w by h. */
export function fitWidth(fit: Look['fit'], w: number, h: number, shape: number): number {
  const tall = h * shape;
  return fit === 'page' ? Math.min(w, tall) : fit === 'fill' ? Math.max(w, tall) : w;
}
