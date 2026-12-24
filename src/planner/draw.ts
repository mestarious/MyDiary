// Draws a designed page with everything on it, for the PDF. Keep it in step with Sheet in Planner.tsx.
import { asset, isDark, loadFonts, loadTypeFont, loadWriting, pageOf, sticker, STICKER, touches, type Book, type Field, type Print, type Writing } from './planner';
import { faceOf, handOf, isRtl, weightOf, type Drawn } from './look';

type Pen = CanvasRenderingContext2D;

export const paint = (width: number, height: number): [HTMLCanvasElement, Pen] => {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.round(height) });
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('No memory for the picture');
  return [canvas, pen];
};
export async function picture(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
async function open(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try { return await picture(url); } finally { URL.revokeObjectURL(url); }
}

/** Splits text into lines as wide as fit; a word longer than a line is cut. */
export function wrap(text: string, width: number, measure: (s: string) => number): string[] {
  return text.split('\n').flatMap(par => {
    const lines: string[] = [];
    let line = '';
    for (const bit of par.split(/(?<=\s)/)) {
      if (measure((line + bit).trimEnd()) <= width) { line += bit; continue; }
      if (line) lines.push(line);
      line = bit;
      while (measure(line.trimEnd()) > width && [...line].length > 1) {
        const chars = [...line];
        let n = chars.length - 1;
        while (n > 1 && measure(chars.slice(0, n).join('')) > width) n--;
        lines.push(chars.slice(0, n).join(''));
        line = chars.slice(n).join('');
      }
    }
    return [...lines, line];
  });
}

/** Writes one line in the middle of the space from top to top + height, as a browser would. */
export function line(pen: Pen, text: string, left: number, right: number, top: number, height: number, align: 'start' | 'center' | 'left' | 'right' = 'start') {
  const rtl = isRtl(text);
  pen.direction = rtl ? 'rtl' : 'ltr';
  const side = align === 'start' ? (rtl ? 'right' : 'left') : align;
  pen.textAlign = side;
  pen.textBaseline = 'alphabetic';
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(text);
  pen.fillText(text, side === 'left' ? left : side === 'right' ? right : (left + right) / 2, top + (height - up - down) / 2 + up);
}

/** Turns what is drawn around the middle of a box. */
const turned = (pen: Pen, rot: number | undefined, cx: number, cy: number, draw: () => void) => {
  pen.save();
  if (rot) { pen.translate(cx, cy); pen.rotate(rot * Math.PI / 180); pen.translate(-cx, -cy); }
  draw();
  pen.restore();
};

export async function drawPage(bookId: string, book: Book, id: string, look: Drawn, width: number): Promise<HTMLCanvasElement> {
  const page = pageOf(book, id);
  if (!page) throw new Error(`No page ${id}`);
  const writing: Writing = await loadWriting(bookId, id);
  const height = width * book.height / book.width;
  const print: Print = book.prints?.[page.print]?.words ? book.prints[page.print] : { words: [], pictures: [], looks: {} };
  const said = (key: string) => (typeof writing[key] === 'string' ? writing[key] as string : undefined);
  const covered = (b: Parameters<typeof touches>[0]) => print.pictures.some(p => !!said(p.id) && touches(p, b));
  const words = print.words
    .filter(w => !(w.hint && covered(w)))
    .map(w => { const now = said(w.id) ?? w.text; return { ...w, now, face: faceOf(look, now) }; })
    // The others are already on the paper.
    .filter(w => print.blank && (w.face || w.now !== w.text || covered(w)));
  const mine = print.pictures.flatMap(p => (said(p.id) ? [{ ...p, now: said(p.id)! }] : []));

  const [paper, blank] = await Promise.all([
    asset(page).then(open),
    print.blank && (words.length || mine.length) ? asset(print.blank).then(open) : undefined,
    loadFonts(['Caveat', ...words.map(w => w.font)]),
    look.font ? loadTypeFont(look.font) : undefined,
  ]);
  const [canvas, pen] = paint(width, height);
  pen.drawImage(paper, 0, 0, canvas.width, canvas.height);
  const bare = (x: number, y: number, w: number, h: number) => {
    if (!blank) return;
    const kx = blank.naturalWidth / width, ky = blank.naturalHeight / height;
    pen.drawImage(blank, x * kx, y * ky, w * kx, h * ky, x, y, w, h);
  };

  for (const w of words) {
    const bw = w.w * width, bh = w.h * height, side = w.rot && w.rot % 180 !== 0;
    const pw = side ? bh : bw, ph = side ? bw : bh;
    bare(w.x * width + (bw - pw) / 2, w.y * height + (bh - ph) / 2, pw, ph);
  }
  for (const b of mine) {
    const x = b.x * width, y = b.y * height, w = b.w * width, h = b.h * height, onto = b.now.startsWith(STICKER);
    if (onto && (b.over || !blank)) { pen.fillStyle = 'rgba(255,255,255,.92)'; pen.fillRect(x, y, w, h); } else if (onto) bare(x, y, w, h);
    const img = await picture(onto ? await sticker(b.now.slice(STICKER.length)) : b.now);
    const k = Math[onto ? 'min' : 'max'](w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    pen.save();
    pen.beginPath(); pen.rect(x, y, w, h); pen.clip();
    pen.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    pen.restore();
  }
  for (const w of words) {
    const bw = w.w * width, bh = w.h * height, size = w.size * height, gap = (w.gap ?? 0) * height, room = w.room * width;
    const left = w.x * width - (w.align === 'middle' ? room / 2 : w.align === 'end' ? room : 0), top = w.y * height;
    const font = (px: number) => `${w.italic ? 'italic ' : ''}${w.weight} ${px * (w.face ? look.scale : 1)}px ${w.face && `"write ${w.face}", `}"planner ${w.font}", sans-serif`;
    pen.font = font(size);
    const fit = Math.min(1, (bw + room) / Math.max(1, pen.measureText(w.now).width + gap * w.now.length));
    turned(pen, w.rot, left + (bw + room) / 2, top + bh / 2, () => {
      pen.font = font(size * fit);
      pen.letterSpacing = `${gap * fit}px`;
      pen.fillStyle = w.color;
      line(pen, w.now, left, left + bw + room, top, bh, w.align === 'middle' ? 'center' : w.align === 'end' ? 'right' : 'left');
    });
  }

  const fields = book.layouts[page.layout], dark = isDark(book.ink);
  for (const f of fields) {
    const x = f.x * width, y = f.y * height, w = f.w * width, h = f.h * height;
    if (f.type === 'tick' || f.type === 'pick' || f.type === 'rate') {
      if (writing[f.id] !== true) continue;
      const img = f.emoji && await sticker(f.emoji).then(picture).catch(() => undefined);
      turned(pen, f.rot, x + w / 2, y + h / 2, () => mark(pen, book, print, f, img, dark, x, y, w, h));
      continue;
    }
    const text = said(f.id) ?? page.values?.[f.id] ?? '';
    if (text.trim()) write(pen, f, text, look, book, x, y, w, h, height);
  }
  return canvas;
}

function mark(pen: Pen, book: Book, print: Print, f: Field, img: HTMLImageElement | '' | undefined, dark: boolean, x: number, y: number, w: number, h: number) {
  const outline = f.group && print.looks[f.group];
  pen.fillStyle = pen.strokeStyle = book.mark;
  pen.beginPath();
  if (img) {
    const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    pen.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  } else if (f.emoji) {
    pen.globalAlpha = 0.6;
    pen.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    pen.fill();
  } else if (outline || f.tint) {
    if (f.tint) pen.fillStyle = f.tint;
    pen.globalAlpha = f.tint && !dark ? 1 : 0.6;
    if (!dark) pen.globalCompositeOperation = 'multiply';
    if (outline) for (const p of outline.split(',')) { const [px, py] = p.trim().split(/\s+/).map(parseFloat); pen.lineTo(x + w * px / 100, y + h * py / 100); }
    else pen.rect(x, y, w, h);
    pen.fill();
  } else if (f.type === 'tick' && !f.rot) {
    const k = Math.min(w, h) / 24, ox = x + (w - 24 * k) / 2, oy = y + (h - 24 * k) / 2;
    for (const [px, py] of [[4, 13], [9, 19], [20, 5]]) pen.lineTo(ox + px * k, oy + py * k);
    pen.lineWidth = 4 * k;
    pen.lineCap = pen.lineJoin = 'round';
    pen.stroke();
  } else {
    pen.globalAlpha = 0.45;
    // Phones with an old WebView get square corners.
    if (pen.roundRect) pen.roundRect(x, y, w, h, Math.min(w, h) * 0.3); else pen.rect(x, y, w, h);
    pen.fill();
  }
}

function write(pen: Pen, f: Field, text: string, look: Drawn, book: Book, x: number, y: number, w: number, h: number, height: number) {
  const tall = (f.lineHeight ?? Math.min(f.h, 50 / book.height)) * height, pad = tall * 0.12, room = w - 2 * pad;
  const set = (k: number) => { pen.font = `${weightOf(look)} ${tall * 0.72 * look.size * k}px ${handOf(look)}`; };
  const measure = (s: string) => pen.measureText(s).width;
  let k = 1, lines: string[];
  // On the screen a long text can be scrolled. On paper it is made smaller instead, so nothing is lost.
  for (;;) {
    set(k);
    lines = f.type === 'area' ? wrap(text, room, measure) : [text];
    const fits = f.type === 'area' ? lines.length * tall * k <= Math.max(h, tall) * 1.02 : measure(text) <= room;
    if (fits || k < 0.25) break;
    k *= 0.93;
  }
  pen.fillStyle = look.color || book.ink;
  if (f.type === 'area') lines.forEach((l, i) => line(pen, l.trimEnd(), x + pad, x + w - pad, y + i * tall * k, tall * k));
  else line(pen, text, x + pad, x + w - pad, y, h);
}
