import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './planner.css';
import { drawPage } from './draw';
import { faceOf, fitWidth, handOf, weightOf, type Drawn } from './look';
import { PageTools, PDF_MOST, usePage, type PdfChoice, type PdfOut } from './PageTools';
import {
  asset, isDark, loadFonts, loadShelf, loadStickers, loadWriting, neighbour, pageOf, saveWriting, shrink, sticker, STICKER, tap, touches, writtenPages,
  type AppId, type Asset, type Book, type Entry, type Field, type Link, type Page, type Print, type Word, type Writing,
} from './planner';

interface Props {
  app: AppId;
  colors: { bg: string; ink: string; card: string; line: string; accent: string };
  onClose: () => void;
  /** Where a finished PDF goes on this phone. */
  pdf: PdfOut;
  /** Hides or shows the phone's own bars. */
  fullScreen?: (on: boolean) => void;
  /** The phone's back button asks this first; true means the planner used it. */
  backRef: React.MutableRefObject<(() => boolean) | null>;
}

const MAX_ZOOM = 5;
const pct = (n: number) => `${n * 100}%`;
const place = (b: { x: number; y: number; w: number; h: number }): React.CSSProperties =>
  ({ position: 'absolute', left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) });

/** Runs a load, and again on retry. */
function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; failed?: boolean }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({});
    load().then(data => live && setState({ data }), e => { console.error('Planner:', e); if (live) setState({ failed: true }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  return { ...state, retry: () => setAttempt(n => n + 1) };
}

/** A saved picture as an <img> address. */
function usePicture(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

/** Loads only when scrolled to: the shelf is long. */
const Cover: React.FC<{ art: Asset; vip?: boolean }> = ({ art, vip }) => {
  const spot = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); watch.disconnect(); } }, { rootMargin: '400px' });
    watch.observe(spot.current!);
    return () => watch.disconnect();
  }, []);
  const { data } = useLoad(async () => (near ? asset(art) : undefined), [art.file, near]);
  const url = usePicture(data);
  return (
    <div ref={spot} className="pl-cover">
      {url && <img src={url} alt="" decoding="async"/>}
      {vip && <span className="pl-vip">👑 VIP</span>}
    </div>
  );
};

/** A coloured sticker, or other if it could not be loaded. */
const Sticker: React.FC<{ code: string; className?: string; other?: React.ReactNode }> = ({ code, className = '', other = null }) => {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let live = true;
    sticker(code).then(u => live && setUrl(u), e => { console.error('Planner:', e); if (live) setUrl(null); });
    return () => { live = false; };
  }, [code]);
  return url ? <img src={url} alt="" draggable={false} className={`pl-sticker ${className}`}/> : <>{url === null && other}</>;
};

/** Categories in the order they are shown; new ones follow. */
const CATEGORIES = [
  'Planner Essentials', 'Planning & Organization', 'Diary & Journaling', 'Well-Being', 'Health & Wellness', 'Faith & Spirit', 'Love & Family',
  'Travel & Hobbies', 'Academic', 'Work & Business', 'Finance & Budget', 'Home & Event',
];
const VIP = 'VIP';

const LOADING = 'Loading…', OFFLINE = 'Could not load. Connect to the internet and try again.';
const message = (text: string, retry?: () => void) => (
  <div className="pl-message" role="status">
    <p>{text}</p>
    {retry && <button onClick={retry}>Try again</button>}
  </div>
);

export default function Planner({ app, colors, onClose, backRef, pdf, fullScreen }: Props) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [filter, setFilter] = useState('');
  const [trail, setTrail] = useState<string[]>([]);
  const [zoom, setZoom] = useState(1);
  const [unsaved, setUnsaved] = useState(false);
  const tools = usePage(!!entry, fullScreen);
  const { look, full, setFull, setSheet } = tools;
  const shelf = useLoad(() => loadShelf(app), [app]);
  const opened = useLoad(async () => (entry ? entry.open() : undefined), [entry]);
  const book = opened.data;

  useEffect(() => { if (book) setTrail([book.start]); }, [book]);

  const leave = () => { setEntry(null); setTrail([]); setZoom(1); setUnsaved(false); };
  const back = (): boolean => {
    if (tools.stepOut()) return true;
    if (trail.length > 1) setTrail(trail.slice(0, -1));
    else if (entry) leave();
    else return false;
    return true;
  };
  backRef.current = back;
  useEffect(() => () => { backRef.current = null; }, [backRef]);

  const go = useCallback((to: string) => setTrail(old => (old[old.length - 1] === to ? old : [...old, to])), []);
  const pageId = trail[trail.length - 1];
  const page = book && pageId ? pageOf(book, pageId) : undefined;
  const before = page && neighbour(book!, pageId, -1), after = page && neighbour(book!, pageId, 1);
  // Turning a page is not a step to come back through, unlike opening a link.
  const turn = (to?: string) => { if (to) setTrail(old => [...old.slice(0, -1), to]); };

  const pdfPages = async (): Promise<PdfChoice[]> => {
    const id = entry!.id, shape = Math.max(1, book!.width / book!.height);
    const pages = (label: string, ids: string[]): PdfChoice => ({
      label, count: ids.length,
      // Long planners are drawn a little smaller, to keep the file easy to send.
      draw: async function* () { for (const p of ids) yield drawPage(id, book!, p, look, (ids.length > 20 ? 1500 : 2000) * shape); },
    });
    const written = await writtenPages(id, book!), all = book!.pages.map(p => p.id);
    return [
      pages('This page', [pageId]), pages(`Pages I wrote on (${written.length})`, written),
      ...(all.length > 1 && all.length <= PDF_MOST ? [pages(`The whole planner (${all.length} pages)`, all)] : []),
    ];
  };

  const group = (title: string, entries: Entry[]) => entries.length > 0 && <>
    <h4>{title}</h4>
    <div className="pl-books">
      {entries.map(e => (
        <button key={e.id} onClick={() => setEntry(e)}>
          <Cover art={e.cover} vip={e.vip}/>
          {e.name}
        </button>
      ))}
    </div>
  </>;

  const shelves = ({ books, singles }: { books: Entry[]; singles: Entry[] }) => {
    const all = [...books, ...singles];
    const names = [...new Set([...CATEGORIES, ...all.map(e => e.category)])].filter(c => all.some(e => e.category === c));
    const fits = (name: string) => (e: Entry) => e.category === name && (filter !== VIP || !!e.vip);
    return <>
      <div className="pl-chips" role="group" aria-label="Categories">
        {['', VIP, ...names].map(name => (
          <button key={name} onClick={() => setFilter(name)} aria-pressed={filter === name}>{name === VIP ? '👑 VIP' : name || 'All'}</button>
        ))}
      </div>
      <div key={filter} className="pl-shelf">
        {names.filter(name => (!filter || filter === VIP || filter === name) && all.some(fits(name))).map(name => (
          <section key={name}>
            <h3>{name}</h3>
            {group('Planners and diaries', books.filter(fits(name)))}
            {group('Single pages', singles.filter(fits(name)))}
          </section>
        ))}
      </div>
    </>;
  };

  return (
    <div className={`planner${full ? ' full' : ''}`} style={{ '--pl-bg': colors.bg, '--pl-ink': colors.ink, '--pl-card': colors.card, '--pl-line': colors.line, '--pl-accent': colors.accent, '--pl-hand': handOf(look), '--pl-weight': weightOf(look) } as React.CSSProperties}>
      {!full && <div className="pl-bar">
        <button onClick={() => { if (!back()) onClose(); }} aria-label="Back">←</button>
        <h2>{page?.title ?? entry?.name ?? 'Planners & diaries'}</h2>
        {page && <>
          <button className="pl-small" onClick={() => setSheet('pdf')} aria-label="Save as PDF">PDF</button>
          <button onClick={() => setFull(true)} aria-label="Full screen">⛶</button>
        </>}
      </div>}
      {unsaved && <div role="alert" className="pl-alert">Not saved. Your phone may be out of space.</div>}

      {!entry && (shelf.failed ? message(OFFLINE, shelf.retry) : !shelf.data ? message(LOADING) : shelves(shelf.data))}
      {entry && (opened.failed ? message(OFFLINE, opened.retry) : !book || !page ? message(LOADING) : (
        <Sheet key={`${entry.id}/${page.id}`} bookId={entry.id} book={book} page={page} look={look} zoom={zoom} setZoom={setZoom} go={go} onSwipe={step => turn(step > 0 ? after : before)} onSaved={ok => setUnsaved(!ok)}/>
      ))}
      {page && !full && <div className="pl-bar pl-tools">
        <button onClick={() => turn(before)} disabled={!before} aria-label="Page before">‹</button>
        {book!.single && <span className="pl-copy">{pageId}</span>}
        <button onClick={() => turn(after)} disabled={!after} aria-label="Next page">›</button>
        <button onClick={() => setZoom(z => Math.max(1, z / 1.5))} disabled={zoom <= 1} aria-label="Zoom out">−</button>
        <button onClick={() => setZoom(z => Math.min(MAX_ZOOM, z * 1.5))} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in">+</button>
        <button onClick={() => setSheet('look')} aria-label="Page settings">Aa</button>
      </div>}
      {page && <PageTools page={tools} title={`${entry!.name}${book!.single ? '' : ` - ${page.title}`}`} designed={!!entry} pdf={pdf} pages={pdfPages}/>}
    </div>
  );
}

interface PrintedProps {
  word: Word; look: Drawn; width: number; height: number; blank?: string; saved?: string; covered: boolean;
  onFocus: () => void; onSave: (text: string) => void;
}

/** A printed word. Until it is tapped or changed the page's own print shows through. */
const Printed: React.FC<PrintedProps> = ({ word, look, width, height, blank, saved, covered, onFocus, onSave }) => {
  const [text, setText] = useState(saved ?? word.text);
  const [typing, setTyping] = useState(false);
  const w = word.w * width, h = word.h * height, size = word.size * height, gap = (word.gap ?? 0) * height;
  const face = faceOf(look, text);
  const live = typing || covered || text !== word.text || !!(face && blank);
  const room = live ? word.room * width : 0;
  const left = word.x * width - (word.align === 'middle' ? room / 2 : word.align === 'end' ? room : 0);
  // Longer words shrink to fit the space around them.
  const font = (px: number) => `${word.italic ? 'italic ' : ''}${word.weight} ${px * (face ? look.scale : 1)}px ${face && `"write ${face}", `}"planner ${word.font}", sans-serif`;
  const long = live ? measure(text, font(size)) + gap * text.length : 0;
  const fit = Math.min(1, (w + room) / Math.max(1, long));
  // The paper hides the old print, and lies under any photo.
  const paper = (style: React.CSSProperties) => <div aria-hidden="true" style={{ position: 'absolute', zIndex: -1, backgroundImage: `url(${blank})`, backgroundSize: `${width}px ${height}px`, ...style }}/>;
  // A turned word covers a box as wide as it is long, so its paper is cut out upright.
  const turned = word.rot && word.rot % 180 !== 0, pw = turned ? h : w, ph = turned ? w : h;
  const px = word.x * width + (w - pw) / 2, py = word.y * height + (h - ph) / 2;
  return <>
    {live && paper({ left: px, top: py, width: pw, height: ph, backgroundPosition: `${-px}px ${-py}px` })}
    <input type="text" autoComplete="off" dir="auto" aria-label={word.text} value={text} readOnly={!blank}
      onFocus={() => { setTyping(true); onFocus(); }} onBlur={() => setTyping(false)}
      onChange={e => { setText(e.target.value); onSave(e.target.value); }}
      className="pl-word"
      style={{
        position: 'absolute', left, top: word.y * height, width: w + room, height: h, padding: 0, lineHeight: `${h}px`,
        font: font(size * fit), letterSpacing: gap * fit, textAlign: word.align === 'middle' ? 'center' : word.align === 'end' ? 'right' : 'left',
        transform: word.rot ? `rotate(${word.rot}deg)` : undefined, color: live ? word.color : 'transparent',
      }}/>
  </>;
};

const pen = document.createElement('canvas').getContext('2d');
const measure = (text: string, font: string) => { if (!pen) return 0; pen.font = font; return pen.measureText(text).width; };

/** A page kept on the phone from before words and pictures could be changed. */
const PLAIN: Print = { words: [], pictures: [], looks: {} };

interface SheetProps {
  bookId: string; book: Book; page: Page; look: Drawn; zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  go: (to: string) => void; onSwipe: (step: 1 | -1) => void; onSaved: (ok: boolean) => void;
}

const Sheet: React.FC<SheetProps> = ({ bookId, book, page, look, zoom, setZoom, go, onSwipe, onSaved }) => {
  // The writing is read before anything can be typed, so a slow read never replaces new words.
  const { data, failed, retry } = useLoad(async () => {
    const [picture, writing] = await Promise.all([asset(page), loadWriting(bookId, page.id)]);
    return { picture, writing };
  }, []);
  const url = usePicture(data?.picture);
  const latest = useRef<Writing>({});
  const [writing, setWriting] = useState<Writing>({});
  useEffect(() => { if (data) { latest.current = data.writing; setWriting(data.writing); } }, [data]);

  const save = (change: Writing) => {
    latest.current = { ...latest.current, ...change };
    saveWriting(bookId, page.id, latest.current).then(() => onSaved(true), e => { console.error('Planner:', e); onSaved(false); });
  };

  // The page without its words is only needed once something is changed, so it never holds up the page.
  const print = book.prints?.[page.print]?.words ? book.prints[page.print] : PLAIN;
  const [blankFile, setBlankFile] = useState<Blob>();
  useEffect(() => {
    loadFonts(['Caveat']);  // the handwriting
    if (!print.blank) return;
    let live = true;
    // Stickers are fetched ahead too, so a tap shows its colour at once, even offline.
    for (const f of book.layouts[page.layout]) if (f.emoji) sticker(f.emoji).catch(() => {});
    Promise.all([asset(print.blank), loadFonts(print.words.map(w => w.font))]).then(([b]) => live && setBlankFile(b), e => console.error('Planner:', e));
    return () => { live = false; };
  }, [print]);
  const blank = usePicture(blankFile);

  const chooser = useRef<HTMLInputElement>(null);
  const chosen = useRef('');
  const [choosing, setChoosing] = useState(false);
  const [badPhoto, setBadPhoto] = useState(false);
  const change = (id: string, value: string) => { setChoosing(false); save({ [id]: value }); setWriting(w => ({ ...w, [id]: value })); };
  const photo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0], id = chosen.current;
    e.target.value = '';
    if (!file) return;
    try { change(id, await shrink(file)); setBadPhoto(false); } catch (err) { console.error('Planner:', err); setBadPhoto(true); }
  };

  const swiped = useRef(onSwipe);
  swiped.current = onSwipe;

  // ── Zoom and swipe ──
  const box = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  const room = fitWidth(look.fit, space.w, space.h, book.width / book.height);
  const ready = !!data && !!url;
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setSpace({ w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [ready]);

  // After a zoom, the point (x, y) of the page goes to (left, top) of the screen.
  const target = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const shown = useRef(zoom);
  const width = room * zoom, height = width * book.height / book.width;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !room || shown.current === zoom) return;
    const left = el.clientWidth / 2, top = el.clientHeight / 2, was = room * shown.current;
    const at = target.current ?? { x: (el.scrollLeft + left) / was, y: (el.scrollTop + top) / (was * book.height / book.width), left, top };
    el.scrollTo(at.x * width - at.left, at.y * height - at.top);
    target.current = null;
    shown.current = zoom;
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let start: { gap: number; zoom: number } | null = null;
    let swipe: { x: number; y: number; atLeft: boolean; atRight: boolean } | null = null;
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const down = (e: TouchEvent) => { start = e.touches.length === 2 ? { gap: gap(e.touches), zoom: shown.current } : null;
      // On a page that is zoomed in, a swipe moves the page until its edge is reached.
      swipe = e.touches.length === 1 ? {
        x: e.touches[0].clientX, y: e.touches[0].clientY,
        atLeft: el.scrollLeft < 2, atRight: el.scrollLeft + el.clientWidth > el.scrollWidth - 2,
      } : null;
    };
    const up = (e: TouchEvent) => {
      if (!swipe || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return;
      if (dx < 0 && swipe.atRight) swiped.current(1);
      if (dx > 0 && swipe.atLeft) swiped.current(-1);
    };
    const move = (e: TouchEvent) => {
      if (!start || e.touches.length !== 2) return;
      e.preventDefault();
      const sheet = el.firstElementChild!.getBoundingClientRect(), view = el.getBoundingClientRect();
      const x = (e.touches[0].clientX + e.touches[1].clientX) / 2, y = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      target.current = { x: (x - sheet.left) / sheet.width, y: (y - sheet.top) / sheet.height, left: x - view.left, top: y - view.top };
      setZoom(Math.min(MAX_ZOOM, Math.max(1, start.zoom * gap(e.touches) / start.gap)));
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', up);
    return () => { el.removeEventListener('touchend', up); el.removeEventListener('touchstart', down); el.removeEventListener('touchmove', move); };
  }, [ready, setZoom]);

  if (failed) return <>{message(OFFLINE, retry)}</>;
  if (!ready) return <>{message(LOADING)}</>;

  // Without printed rules, a line of writing is as tall as on the ruled pages.
  const lineOf = (f: Field) => (f.lineHeight ?? Math.min(f.h, 50 / book.height)) * height;
  const fields = book.layouts[page.layout];
  const on = (id: string) => writing[id] === true;
  const dark = isDark(book.ink);

  // Writing this small cannot be read, so tapping it brings the page closer.
  const comeCloser = (f: { x: number; y: number }, line: number) => {
    if (line >= 22 || !box.current) return;
    target.current = { x: f.x, y: f.y, left: 16, top: box.current.clientHeight / 4 };
    setZoom(z => Math.min(MAX_ZOOM, z * 28 / line));
  };

  const link = (l: Link, i: number) =>
    <button key={`${l.to}-${i}`} aria-label={l.label} onClick={() => go(l.to)} style={place(l)}/>;

  // A link as big as a cover lies under its words and pictures, so it gets a button that is always free to tap.
  const big = (l: Link) => l.w * l.h >= 0.1;
  const openers = page.links.filter(big).map(l => {
    const below = l.y + l.h < 0.93;
    return (
      <button key={l.to} aria-label={l.label} onClick={() => go(l.to)}
        style={{ position: 'absolute', left: pct(l.x + l.w / 2), top: pct(l.y + l.h), transform: `translate(-50%, ${below ? '6px' : 'calc(-100% - 10px)'})` }}
        className="pl-open">Open →</button>
    );
  });

  const field = (f: Field) => {
    if (f.type === 'tick' || f.type === 'pick' || f.type === 'rate') {
      const checked = on(f.id), look = f.group && print.looks[f.group];
      return (
        <button key={f.id} role="checkbox" aria-checked={checked} aria-label={f.label}
          onClick={() => { const change = tap(fields, f, on); save(change); setWriting(w => ({ ...w, ...change })); }}
          style={{ ...place(f), transform: f.rot ? `rotate(${f.rot}deg)` : undefined }} className="pl-tick">
          {checked && (f.emoji
            ? <Sticker code={f.emoji} className="pl-pop" other={<span style={{ borderRadius: '50%', background: book.mark, opacity: 0.6 }}/>}/>
            : look || f.tint
            // Multiplied, so the printed lines of the face or star stay on top of the colour.
            ? <span style={{ background: f.tint ?? book.mark, opacity: f.tint && !dark ? 1 : 0.6, clipPath: look && `polygon(${look})`, mixBlendMode: dark ? 'normal' : 'multiply' }}/>
            : f.type === 'tick' && !f.rot
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 6L20 5" fill="none" stroke={book.mark} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : <span style={{ borderRadius: '30%', background: book.mark, opacity: 0.45 }}/>)}
        </button>
      );
    }
    const line = lineOf(f);
    const props = {
      'aria-label': f.label, dir: 'auto', defaultValue: (data.writing[f.id] ?? page.values?.[f.id] ?? '') as string,
      onFocus: () => comeCloser(f, line),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => save({ [f.id]: e.target.value }),
      className: 'pl-field',
      style: { ...place(f), padding: `0 ${line * 0.12}px`, fontSize: line * 0.72 * look.size, lineHeight: `${line}px` },
    };
    return f.type === 'area' ? <textarea key={f.id} {...props}/> : <input key={f.id} type="text" autoComplete="off" {...props}/>;
  };

  return <>
    {choosing && <Stickers changed={!!writing[chosen.current]}
      onPhoto={() => { setChoosing(false); chooser.current!.click(); }} onPick={code => change(chosen.current, code && STICKER + code)} onClose={() => setChoosing(false)}/>}
    <div ref={box} className="pl-view" style={{ '--ink': look.color || book.ink } as React.CSSProperties}>
      <input ref={chooser} type="file" accept="image/*" hidden onChange={photo}/>
      {badPhoto && <div role="alert" className="pl-alert">Could not open that picture. Try another one.</div>}
      <div className="pl-page" style={{ width, height }}>
        <img src={url} alt={page.title} draggable={false} className="pl-paper"/>
        {page.links.filter(big).map(link)}
        {print.pictures.map((b, i) => {
          const mine = writing[b.id] as string | undefined;
          return (
            <React.Fragment key={b.id}>
              <button aria-label={`Change picture ${i + 1}`} onClick={() => { chosen.current = b.id; setChoosing(true); }}
                // Under a sticker the paper hides the old picture, or plain white where a word is printed across it.
                style={{ ...place(b), ...(mine?.startsWith(STICKER) && (b.over || !blank ? { background: 'rgba(255,255,255,.92)' }
                  : { backgroundImage: `url(${blank})`, backgroundSize: `${width}px ${height}px`, backgroundPosition: `${-b.x * width}px ${-b.y * height}px` })) }}>
                {mine?.startsWith(STICKER) ? <Sticker code={mine.slice(STICKER.length)} className="pl-pop"/> : mine && <img src={mine} alt="" draggable={false} style={{ objectFit: 'cover' }}/>}
              </button>
              {/* On a small picture it would hide the sticker; the chooser can put the original back too. */}
              {mine && b.w * width > 90 && <button aria-label={`Put back picture ${i + 1}`} onClick={() => change(b.id, '')}
                style={{ position: 'absolute', left: `calc(${pct(b.x + b.w)} - 28px)`, top: pct(b.y), zIndex: 1 }}
                className="pl-undo">×</button>}
            </React.Fragment>
          );
        })}
        {print.words.filter(w => !(w.hint && print.pictures.some(b => !!writing[b.id] && touches(b, w)))).map(w => (
          <Printed key={w.id} word={w} look={look} width={width} height={height} blank={blank} saved={data.writing[w.id] as string | undefined}
            covered={print.pictures.some(b => !!writing[b.id] && touches(b, w))}
            onFocus={() => comeCloser(w, w.size * height * 1.4)} onSave={text => save({ [w.id]: text })}/>
        ))}
        {page.nav && book.nav.map(link)}
        {page.links.filter(l => !big(l)).map(link)}
        {fields.map(field)}
        {openers}
      </div>
    </div>
  </>;
};

interface StickersProps { changed: boolean; onPhoto: () => void; onPick: (code: string) => void; onClose: () => void }

/** What to put in place of a picture: a photo, a sticker, or the original. */
const Stickers: React.FC<StickersProps> = ({ changed, onPhoto, onPick, onClose }) => {
  const { data, failed, retry } = useLoad(loadStickers, []);
  const [group, setGroup] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!, hide = () => { if (document.hidden) el.close(); };
    el.showModal();
    // It lies over everything, so it must not stay on top of an app's lock screen.
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  return (
    <dialog ref={dialog} aria-label="Choose a picture" onClose={onClose} onClick={e => { if (e.target === dialog.current) onClose(); }} className="planner-stickers">
      <div className="pl-choose">
        <div className="pl-ways">
          <button onClick={onPhoto}>📷 Photo from my phone</button>
          {changed && <button onClick={() => onPick('')}>↺ Original</button>}
          <button onClick={onClose} aria-label="Close">×</button>
        </div>
        {failed ? message(OFFLINE, retry) : !data ? message(LOADING) : <>
          <div className="pl-groups">
            {data.map((g, i) => <button key={g.name} aria-label={g.name} aria-pressed={i === group} onClick={() => setGroup(i)}><Sticker code={g.emoji[0]}/></button>)}
          </div>
          <div key={group} className="pl-all">
            {data[group].emoji.map(code => (
              <button key={code} aria-label={String.fromCodePoint(...code.split('-').map(c => parseInt(c, 16)))} onClick={() => onPick(code)}><Sticker code={code}/></button>
            ))}
          </div>
        </>}
      </div>
    </dialog>
  );
};
