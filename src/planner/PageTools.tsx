import React, { useEffect, useRef, useState } from 'react';
import './tools.css';
import { loadFontGroups, loadSample, loadTypeFont, type FontGroup, type TypeFont } from './planner';
import { COLORS, setLook, SIZES, useLook, type Drawn, type Look } from './look';
import { fileName, makePdf, type Shot } from './pdf';

/** Picks the Arabic or the English words. */
export type Say = (ar: string, en: string) => string;
export const ENGLISH: Say = (_ar, en) => en;

/** Closes the sheet that is open, for the phone's back button. */
export const closeSheet = (): boolean => {
  const open = document.querySelector<HTMLDialogElement>('dialog.planner-stickers[open]');
  open?.close();
  return !!open;
};

const Dialog: React.FC<{ title: string; A: Say; onClose: () => void; children: React.ReactNode }> = ({ title, A, onClose, children }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!, hide = () => { if (document.hidden) el.close(); };
    el.showModal();
    // It lies over everything, so it must not stay on top of an app's lock screen.
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  return (
    <dialog ref={dialog} aria-label={title} onClose={onClose} onClick={e => { if (e.target === dialog.current) onClose(); }} className="planner-stickers pl-sheet">
      <div className="pl-head"><h3>{title}</h3><button onClick={onClose} aria-label={A('إغلاق', 'Close')}>×</button></div>
      <div className="pl-body">{children}</div>
    </dialog>
  );
};

const Choice = <T,>({ label, value, options, onPick }: { label: string; value: T; options: [T, React.ReactNode, string?][]; onPick: (v: T) => void }) => (
  <div className="pl-row" role="group" aria-label={label}>
    <span>{label}</span>
    <div>{options.map(([v, text, name]) => <button key={String(v)} aria-pressed={v === value} aria-label={name} onClick={() => onPick(v)}>{text}</button>)}</div>
  </div>
);

const Switch: React.FC<{ label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }> = ({ label, on, onChange, disabled }) => (
  <button role="switch" aria-checked={on} disabled={disabled} className="pl-switch" onClick={() => onChange(!on)}><span>{label}</span><i/></button>
);

/** A font's name in the font itself, fetched when it is scrolled to. */
const FontName: React.FC<{ font: TypeFont; chosen: boolean; busy: boolean; onPick: () => void }> = ({ font, chosen, busy, onPick }) => {
  const spot = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      loadSample(font).then(() => live && setReady(true), e => console.error('Planner:', e));
    }, { rootMargin: '200px' });
    watch.observe(spot.current!);
    return () => { live = false; watch.disconnect(); };
  }, [font]);
  // Nastaliq letters stand far taller than their size, so Arabic samples get a taller line and the font's own scale.
  return (
    <button ref={spot} aria-pressed={chosen} aria-label={font.family} disabled={busy} onClick={onPick}>
      <b style={{ fontFamily: ready ? `"sample ${font.family}"` : undefined, ...(font.arabic && { fontSize: 19 * (font.scale ?? 1), lineHeight: '42px' }) }}>{font.arabic ? (font.pashto ? 'زه لیکم' : 'اردو تحریر') : font.family}</b>
      <small>{busy ? '…' : font.arabic ? font.family : ''}</small>
    </button>
  );
};

interface LookProps {
  A: Say; look: Look; onChange: (change: Partial<Look>) => void; onClose: () => void;
  /** A designed page: it has printed words and can be fitted to the screen. */
  designed: boolean;
}

/** The "Aa" sheet: fonts, how the writing looks, and how a page opens. */
const LookSheet: React.FC<LookProps> = ({ A, look, onChange, onClose, designed }) => {
  const [groups, setGroups] = useState<FontGroup[]>();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  const offline = A('تعذّر التحميل. اتصل بالإنترنت ثم حاول مرة أخرى.', 'Could not load. Connect to the internet and try again.');
  const load = () => { setProblem(''); loadFontGroups().then(setGroups, e => { console.error('Planner:', e); setProblem(offline); }); };
  useEffect(load, []);
  const pick = (family: string) => {
    setBusy(family);
    setProblem('');
    // Fetched first, so a font that did not arrive never replaces the one in use.
    loadTypeFont(family).then(() => onChange({ font: family }), e => { console.error('Planner:', e); setProblem(offline); }).finally(() => setBusy(''));
  };
  return (
    <Dialog title={A('إعدادات الصفحة', 'Page settings')} A={A} onClose={onClose}>
      <Choice label={A('حجم الكتابة', 'Writing size')} value={look.size} onPick={size => onChange({ size })}
        options={SIZES.map((s, i) => [s, <span style={{ fontSize: 13 + i * 3 }}>A</span>, [A('صغير', 'Small'), A('عادي', 'Normal'), A('كبير', 'Large'), A('أكبر', 'Largest')][i]])}/>
      <Choice label={A('لون الكتابة', 'Writing colour')} value={look.color} onPick={color => onChange({ color })}
        options={COLORS.map((c, i) => [c, c ? <i className="pl-dot" style={{ background: c }}/> : A('تلقائي', 'Auto'), c && [A('أسود', 'Black'), A('أزرق', 'Blue'), A('أحمر', 'Red'), A('أخضر', 'Green'), A('بنفسجي', 'Purple'), A('أبيض', 'White')][i - 1]])}/>
      <Switch label={A('خط عريض', 'Bold writing')} on={look.bold} onChange={bold => onChange({ bold })}/>
      {designed && <>
        <Switch label={A('غيّر خط الكلمات المطبوعة أيضًا', 'Change the printed words too')} on={look.words && !!look.font} disabled={!look.font} onChange={words => onChange({ words })}/>
        <Choice<Look['fit']> label={A('حجم الصفحة', 'Page fit')} value={look.fit} onPick={fit => onChange({ fit })}
          options={[['width', A('العرض', 'Width')], ['page', A('الصفحة كاملة', 'Whole page')], ['fill', A('ملء الشاشة', 'Fill')]]}/>
      </>}
      <Switch label={A('افتح الصفحات بملء الشاشة', 'Open pages in full screen')} on={look.full} onChange={full => onChange({ full })}/>
      <h4>{A('الخط', 'Font')}</h4>
      {problem && <p role="alert" className="pl-note">{problem} {!groups && <button onClick={load}>{A('حاول مرة أخرى', 'Try again')}</button>}</p>}
      <div className="pl-faces">
        <button aria-pressed={!look.font} onClick={() => onChange({ font: '' })}><b>{A('الافتراضي', 'Default')}</b></button>
      </div>
      {groups?.map(g => (
        <section key={g.name}>
          <h5>{A(g.ar, g.name)}</h5>
          <div className="pl-faces">
            {g.fonts.map(f => <FontName key={f.family} font={f} chosen={look.font === f.family} busy={busy === f.family} onPick={() => pick(f.family)}/>)}
          </div>
        </section>
      ))}
    </Dialog>
  );
};

/** How an app hands over a finished PDF. Each answers with what to tell the person, or nothing. */
export interface PdfOut { save: (pdf: Blob, name: string) => Promise<string | void>; share?: (pdf: Blob, name: string) => Promise<void> }
/** Pages to put in a PDF. They are drawn one at a time, so a long planner fits in a phone's memory. */
export interface PdfChoice { label: string; count: number; draw: (paper: Look['paper']) => AsyncGenerator<HTMLCanvasElement> }
/** More pages than this go into a second file: phones cannot pass on very big ones. */
export const PDF_MOST = 100;

interface PdfProps { A: Say; title: string; look: Look; onChange: (change: Partial<Look>) => void; load: () => Promise<PdfChoice[]>; out: PdfOut; onClose: () => void }

const PdfSheet: React.FC<PdfProps> = ({ A, title, look, onChange, load, out, onClose }) => {
  const [choices, setChoices] = useState<PdfChoice[]>([]);
  const [chosen, setChosen] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const stop = useRef(false);
  useEffect(() => {
    // Set here too: React runs this twice while an app is being developed.
    stop.current = false;
    load().then(setChoices, e => { console.error('Planner:', e); setNote(A('تعذّر فتح الصفحات.', 'Could not open the pages.')); });
    return () => { stop.current = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choice = choices[chosen];
  const make = async (send: NonNullable<PdfOut['share']> | PdfOut['save']) => {
    setNote('');
    setDone(0);
    try {
      let shots: Shot[] = [], n = 0, told = '';
      const files = Math.ceil(choice.count / PDF_MOST);
      const finish = async () => {
        const part = Math.ceil(n / PDF_MOST);
        told = (await send(makePdf(shots, look.paper), fileName(files > 1 ? `${title} (${part} of ${files})` : title))) || '';
        shots = [];
      };
      for await (const canvas of choice.draw(look.paper)) {
        if (stop.current) return;
        const { width, height } = canvas;
        const jpeg = await new Promise<Blob>((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('No memory for the picture'))), 'image/jpeg', 0.88));
        // Gives the memory back now rather than whenever the phone tidies up.
        canvas.width = canvas.height = 0;
        shots.push({ jpeg, width, height });
        setDone(++n);
        if (shots.length === PDF_MOST) await finish();
      }
      if (shots.length) await finish();
      setNote(told ? A(`تم الحفظ في ${told}`, `Saved to ${told}`) : A('ملف PDF جاهز.', 'Your PDF is ready.'));
    } catch (e) {
      console.error('Planner:', e);
      setNote(A('تعذّر إنشاء ملف PDF. تأكد من الإنترنت ومساحة الهاتف ثم حاول مرة أخرى.', 'Could not make the PDF. Check the internet and your phone’s free space, then try again.'));
    } finally { setDone(null); }
  };
  return (
    <Dialog title={A('حفظ بصيغة PDF', 'Save as PDF')} A={A} onClose={onClose}>
      <div className="pl-list" role="radiogroup" aria-label={A('الصفحات', 'Pages')}>
        {choices.map((c, i) => (
          <button key={c.label} role="radio" aria-checked={i === chosen} disabled={done !== null || !c.count} onClick={() => setChosen(i)}>{c.label}</button>
        ))}
      </div>
      <Choice<Look['paper']> label={A('الورق', 'Paper')} value={look.paper} onPick={paper => onChange({ paper })} options={[['a4', 'A4'], ['letter', 'Letter']]}/>
      <div className="pl-go">
        <button disabled={!choice || done !== null} onClick={() => make(out.save)}>
          {done === null ? A('حفظ PDF', 'Save PDF') : choice.count === 1 ? A('جارٍ التجهيز…', 'Making it…') : A(`الصفحة ${done} من ${choice.count}`, `Page ${done} of ${choice.count}`)}
        </button>
        {out.share && <button disabled={!choice || done !== null} onClick={() => make(out.share!)}>{A('مشاركة', 'Share')}</button>}
      </div>
      {note && <p role="status" className="pl-note">{note}</p>}
    </Dialog>
  );
};

export interface PageState {
  /** What was picked. */
  picked: Look;
  /** What to draw with: the page's own font until the picked one has arrived. */
  look: Drawn;
  full: boolean;
  setFull: (on: boolean) => void;
  sheet: 'look' | 'pdf' | null;
  setSheet: (sheet: 'look' | 'pdf' | null) => void;
  /** For the phone's back button: closes a sheet or leaves full screen. False when there was nothing to do. */
  stepOut: () => boolean;
}

/** Fonts, full screen and PDF for the page that is open. reading is false while a list is shown. */
export function usePage(reading: boolean, fullScreen?: (on: boolean) => void, first?: Partial<Look>): PageState {
  const picked = useLook(first);
  const [hand, setHand] = useState<TypeFont>();
  useEffect(() => {
    let live = true;
    if (picked.font) loadTypeFont(picked.font).then(f => live && setHand(f), e => console.error('Planner:', e));
    return () => { live = false; };
  }, [picked.font]);
  const ready = hand?.family === picked.font ? hand : undefined, scale = ready?.scale ?? 1;
  const look: Drawn = { ...picked, font: ready?.family ?? '', size: picked.size * scale, scale, arabic: !!ready?.arabic };
  const [full, setFull] = useState(false);
  const [sheet, setSheet] = useState<PageState['sheet']>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setFull(reading && picked.full); setSheet(null); }, [reading]);
  useEffect(() => {
    if (!full) return;
    fullScreen?.(true);
    return () => fullScreen?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);
  const stepOut = () => {
    if (closeSheet()) return true;
    if (full) setFull(false);
    return full;
  };
  return { picked, look, full, setFull, sheet, setSheet, stepOut };
}

/** The sheets of an open page, and its two buttons in full screen. */
export const PageTools: React.FC<{ page: PageState; A?: Say; title: string; designed: boolean; pdf: PdfOut; pages: () => Promise<PdfChoice[]> }> = ({ page, A = ENGLISH, title, designed, pdf, pages }) => <>
  {page.full && <div className="pl-float">
    <button onClick={() => page.setSheet('look')} aria-label={A('إعدادات الصفحة', 'Page settings')}>Aa</button>
    <button onClick={() => page.setFull(false)} aria-label={A('الخروج من ملء الشاشة', 'Leave full screen')}>✕</button>
  </div>}
  {page.sheet === 'look' && <LookSheet A={A} look={page.picked} onChange={setLook} designed={designed} onClose={() => page.setSheet(null)}/>}
  {page.sheet === 'pdf' && <PdfSheet A={A} title={title} look={page.picked} onChange={setLook} load={pages} out={pdf} onClose={() => page.setSheet(null)}/>}
</>;
