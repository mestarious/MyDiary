import '../journalFonts';
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AppState, JournalEntry, JournalMood } from '../types';
import { Icon } from './Icons';
import { ConfirmDialog } from './ConfirmDialog';
import { localYmd, calcStreak } from '../utils';
import { playCoinSound, startFocusSound, stopFocusSound } from '../utils/audio';
import { startJournalAmbience, stopJournalAmbience, type AmbienceKind } from '../utils/journalAmbience';
import { t, arHelper, numHelper, fmtDate, type LangCode } from '../i18n';
import { FONTS, JOURNAL_BGS, bgInk, MOODS_BASE, MOODS, ENTRY_TYPES_BASE, ENTRY_TYPES, FAB_ENTRIES, JOURNAL_TEMPLATES, BULLET_EMOJIS, FOCUS_SOUNDS, PROMPTS, wc, fmt, fmtSm, fmtElapsed } from './journalData';
import { JournalBgAnim } from './JournalBgAnim';
import { EntryCard } from './EntryCard';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { saveAudio, deleteAudio } from '../utils/audioStorage';
import { saveImage, deleteImage } from '../utils/imageStorage';
import { StoredImage } from './StoredImage';
import { hasContent } from '../entry';
import { VoiceRecorderModal } from './VoiceRecorderModal';
import { useBackHandler } from '../hooks/useBackHandler';

interface JournalProps {
  state:         AppState;
  onChangeState: (update: Partial<AppState>) => void;
  onMenuOpen:    () => void;
  onPlanner:     () => void;
  triggerNew?:   number;
  onViewChange?: (view: string) => void;
  openEntry?:    { id: number; n: number };
}

// ────────────────────────────────────────────────────────────────────────
export const JournalTab: React.FC<JournalProps> = ({ state, onChangeState, onMenuOpen, onPlanner, triggerNew, onViewChange, openEntry }) => {
  type View = 'list' | 'write' | 'read' | 'insights';
  const lang = ((state as any).language || 'en') as LangCode;
  const T = (key: Parameters<typeof t>[1]) => t(lang, key);
  const A = arHelper(lang);
  const N = numHelper(lang);

  const mLabel = (id: string) => { const m = MOODS_BASE.find(x => x.id === id); return m ? A(m.labelAr, m.labelEn) : id; };
  const eLabel = (id: string) => { const e = ENTRY_TYPES_BASE.find(x => x.id === id); return e ? A(e.labelAr, e.labelEn) : id; };

  const [view, setView]         = useState<View>('list');
  useEffect(() => { onViewChange?.(view); }, [view, onViewChange]);
  // Writing is full-screen: tell App to drop the tab bar while it is open.
  useEffect(() => {
    const say = (on: boolean) => window.dispatchEvent(new CustomEvent('m360:journalWriting', { detail: on }));
    say(view === 'write');
    return () => { say(false); };
  }, [view]);
  // Where the writer was opened FROM, so hardware BACK returns there (an entry
  // opened via the reader goes write → read → list; a brand-new entry or a card
  // "edit" goes write → list directly).
  const [writeFrom, setWriteFrom] = useState<'list' | 'read'>('list');
  // The To-Do list moved to its own tab; the Journal is Diary-only now.
  const [editing, setEditing]   = useState<JournalEntry & { entryType?: string } | null>(null);
  const [search, setSearch]     = useState('');
  // Whether the search bar is revealed. Kept SEPARATE from the query text so the
  // bar can be open while empty without stuffing a sentinel into the input value
  // (the old `search === '__open__'` trick leaked "__open__" into the box and
  // prefixed every typed query, so search matched nothing).
  const [searchOpen, setSearchOpen] = useState(false);
  const showSearch = searchOpen || search.length > 0;
  const [filterMood, setFilterMood]     = useState<JournalMood|'all'>('all');
  const [filterFav, setFilterFav]       = useState(false);
  const [tagInput, setTagInput]         = useState('');

  const selectedFont = FONTS.find(f => f.id === editing?.font) || FONTS[0];
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [charCount, setCharCount]       = useState(0);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState(false);
  // Bottom toolbar collapses while actively typing (frees space); shown otherwise.
  const [toolbarOpen, setToolbarOpen]   = useState(true);
  // Whether the body textarea is focused (actively writing). Drives toolbar
  // placement: while NOT writing the toolbar sits above the Save button for easy
  // access; while writing it moves below (and collapses) to free the writing area.
  const [isWriting, setIsWriting]       = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const autoSaveRef = useRef<any>(null);

  // Auto-grow the body textarea to fit its content so it never scrolls internally —
  // this lets the browser natively keep the caret line in view as you write, instead
  // of the current line vanishing below the fold.
  const growBody = () => {
    const ta = bodyRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight}px`;
    // With no internal textarea scroll, the browser keeps the caret line visible by
    // scrolling the outer container natively — that's what fixes the vanishing text.
  };

  // Attach photos: downscale each pick to a compact JPEG and save it in
  // IndexedDB right away; the entry only keeps a small "idb:" ref.
  const addImages = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const MAX = 1280, QUALITY = 0.7;
    const out: string[] = [];
    let failed = 0;
    for (const f of Array.from(files).slice(0, 6)) {
      try {
        const blob = await new Promise<Blob>((resolve, reject) => {
          const img = new Image();
          const url = URL.createObjectURL(f);
          img.onload = () => {
            URL.revokeObjectURL(url);
            let { width, height } = img;
            if (width > height && width > MAX) { height = Math.round(height * MAX / width); width = MAX; }
            else if (height > MAX) { width = Math.round(width * MAX / height); height = MAX; }
            const c = document.createElement('canvas'); c.width = width; c.height = height;
            const ctx = c.getContext('2d'); if (!ctx) return reject(new Error('no ctx'));
            ctx.drawImage(img, 0, 0, width, height);
            c.toBlob(b => b ? resolve(b) : reject(new Error('encode failed')), 'image/jpeg', QUALITY);
          };
          img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
          img.src = url;
        });
        out.push(await saveImage(blob));
      } catch { failed++; }
    }
    if (failed) alert(failed === 1 ? "One photo couldn't be added." : `${failed} photos couldn't be added.`);
    if (out.length) setEditing(p => p ? { ...p, images: [...(p.images || []), ...out] } : p);
  };
  // A photo or voice note a saved entry still uses is deleted only when that
  // entry is saved without it (saveEntry), so leaving without saving, or a crash,
  // never leaves the saved entry pointing at nothing. Unsaved ones go right away.
  const savedUses = (ref: string | number) => entries.some(x => x.voiceNoteId === ref || x.images?.includes(ref as string));
  const removeImage = (i: number) => {
    const ref = editing?.images?.[i];
    if (ref && !savedUses(ref)) deleteImage(ref).catch(() => {});
    setEditing(p => p ? { ...p, images: (p.images || []).filter((_, idx) => idx !== i) } : p);
  };

  // ── New state ──────────────────────────────────────────────────────────
  const [showFabMenu, setShowFabMenu]         = useState(false);
  const [fabView, setFabView]                 = useState<'entries' | 'templates'>('entries');
  const [showMeta, setShowMeta]               = useState(true); // Mood/Type open by default
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [showBulletPicker, setShowBulletPicker] = useState(false);
  const [bulletEmoji, setBulletEmoji]         = useState<string | null>(null);
  // Bottom-sheet launchers for the redesigned editor action bar.
  const [showToolsSheet, setShowToolsSheet]   = useState(false);
  const [showMoodSheet, setShowMoodSheet]     = useState(false);
  const [writingSound, setWritingSound]       = useState<string | null>(null);

  const [journalBg, setJournalBg] = useState(() => {
    try { return localStorage.getItem('journal_bg') || 'ramadan_lantern'; } catch { return 'ramadan_lantern'; }
  });
  const [showBgPicker, setShowBgPicker] = useState(false);
  const pickBg = (id: string) => {
    setJournalBg(id);
    try { localStorage.setItem('journal_bg', id); } catch {}
    // The chosen background belongs to THIS entry. Stamp it on the in-memory entry…
    setEditing(p => p ? ({ ...p, bgId: id } as any) : p);
    // …and, if the entry is already saved, persist it to storage IMMEDIATELY (mirrors
    // pickFont). Without this, changing a saved note's background only updated the
    // transient editing object + the global default, so every other note that had no
    // saved bgId showed the newly-picked background — the "applies to all" bug.
    if (editing && entries.find(x => x.id === editing.id)) {
      onChangeState({ journalEntries: entries.map(x => x.id === editing.id ? ({ ...x, bgId: id } as any) : x) });
    }
  };
  // ── Scene sounds: ambience matched to the chosen background ────────────
  const [bgSoundOn, setBgSoundOn] = useState(() => {
    try { return localStorage.getItem('journal_bg_sound') !== '0'; } catch { return true; }
  });
  const toggleBgSound = () => {
    setBgSoundOn(v => {
      try { localStorage.setItem('journal_bg_sound', v ? '0' : '1'); } catch {}
      return !v;
    });
  };

  // ── Voice journaling ────────────────────────────────────────────────────
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);

  const entries: JournalEntry[] = state.journalEntries || [];
  const streak = calcStreak(entries.map(e => e.createdAt));

  const todayPrompt = PROMPTS[new Date().getDate() % PROMPTS.length];

  // Keep the body textarea sized to its content (open, typing, bullets, font change)
  // so the current line is always visible while writing.
  useEffect(() => { if (view === 'write') { const t = setTimeout(growBody, 0); return () => clearTimeout(t); } }, [view, editing?.body, editing?.font]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-save ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!editing) return;
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => {
      if (hasContent(editing)) saveEntry(editing, true);
    }, 2500);
    return () => clearTimeout(autoSaveRef.current);
  }, [editing?.body, editing?.title, editing?.mood, editing?.voiceNoteId, editing?.images, editing?.tags, editing?.folder]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save the open entry the moment the app is hidden (app switch, photo picker,
  // PIN re-lock), so a kill in the background doesn't lose the last words.
  const flushDraft = useRef<() => void>(() => {});
  flushDraft.current = () => { if (view === 'write' && editing && hasContent(editing)) saveEntry(editing, true); };
  useEffect(() => {
    const onHide = () => { if (document.hidden) flushDraft.current(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // ── Ambient sound lifecycle ────────────────────────────────────────────
  useEffect(() => {
    if (view !== 'write') {
      try { stopFocusSound(); } catch {}
      return;
    }
    if (writingSound) {
      try { startFocusSound(writingSound); } catch {}
    } else {
      try { stopFocusSound(); } catch {}
    }
    return () => { try { stopFocusSound(); } catch {} };
  }, [writingSound, view]);

  // ── Scene ambience lifecycle: only while actively writing ────────────
  // Sound starts only when the user opens the write editor. Stops immediately
  // when they go back to the list, read, or insights views — and also stops
  // if they pick a manual writing sound (so the two never overlap).
  // Open FAB menu when the parent nav FAB triggers a new entry
  useEffect(() => {
    const e = openEntry && entries.find(x => x.id === openEntry.id);
    if (e) { setEditing(e); setView('read'); }
  }, [openEntry?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevTrigger = useRef(triggerNew ?? 0);
  useEffect(() => {
    if ((triggerNew ?? 0) > prevTrigger.current) {
      prevTrigger.current = triggerNew ?? 0;
      if (view === 'list') setShowFabMenu(true);
    }
  }, [triggerNew, view]);

  useEffect(() => {
    const sceneSound = (JOURNAL_BGS.find(b => b.id === journalBg) as any)?.sound as AmbienceKind | undefined;
    if (view === 'write' && bgSoundOn && sceneSound && !writingSound) {
      try { startJournalAmbience(sceneSound); } catch {}
    } else {
      try { stopJournalAmbience(); } catch {}
    }
    return () => { try { stopJournalAmbience(); } catch {} };
  }, [journalBg, bgSoundOn, view, writingSound]);

  const blank = (withPrompt = false, type = 'reflection'): JournalEntry & { entryType: string } => ({
    id:         Date.now(),
    title:      '',
    body:       withPrompt ? `${todayPrompt.text}\n\n` : '',
    mood:       undefined as any,
    tags:       [],
    folder:     'Personal',
    isFavorite: false,
    isDraft:    true,
    prompt:     withPrompt ? todayPrompt.text : undefined,
    wordCount:  0,
    entryType:  type,
    font:       FONTS[0].id,
    bgId:       journalBg,   // capture the current background per-entry so it's remembered on read
    createdAt:  new Date().toISOString(),
    updatedAt:  new Date().toISOString(),
  });

  const openNew = (withPrompt = false, type = 'reflection', prefillBody?: string, bgOverride?: string) => {
    const entry = blank(withPrompt, type);
    if (prefillBody) entry.body = prefillBody;
    if (bgOverride) entry.bgId = bgOverride;
    setEditing(entry);
    setCharCount(0);
    setBulletEmoji(null);
    setShowMeta(false);
    if (bgOverride) pickBg(bgOverride);
    setWriteFrom('list');
    setView('write');
    // Start the caret in the Title field on a new entry (not the body).
    setTimeout(() => titleRef.current?.focus(), 150);
  };

  const saveEntry = (e: typeof editing, silent = false) => {
    if (!e) return;
    const updated = { ...e, wordCount: wc(e.body), updatedAt: new Date().toISOString(), isDraft: false };
    const existing = entries.find(x => x.id === e.id);
    const next = existing
      ? entries.map(x => x.id === e.id ? updated : x)
      : [...entries, updated];
    onChangeState({ journalEntries: next });
    for (const ref of existing?.images || []) if (!updated.images?.includes(ref)) deleteImage(ref).catch(() => {});
    if (existing?.voiceNoteId != null && existing.voiceNoteId !== updated.voiceNoteId) deleteAudio(existing.voiceNoteId).catch(() => {});
    if (!silent) { playCoinSound(); back(); }
  };

  const deleteEntry = (id: number) => {
    const entry = entries.find(x => x.id === id);
    if (entry?.voiceNoteId != null) deleteAudio(entry.voiceNoteId).catch(() => {});
    for (const ref of entry?.images || []) deleteImage(ref).catch(() => {});
    onChangeState({ journalEntries: entries.filter(x => x.id !== id) });
    back();
  };

  const back = () => {
    setView('list');
    setEditing(null);
    setTagInput('');
    setWritingSound(null);
    setBulletEmoji(null);
    setShowMeta(false);
    try { stopFocusSound(); } catch {}
  };

  // Hardware/gesture BACK: step back one level within the Journal instead of
  // letting the app router jump to the Home tab. Order: close an open picker →
  // writer → (reader | list) → reader → list → close search. Only the last
  // step (already at the list root) is left to the router, which then leaves the
  // Journal tab as expected.
  const anyPickerOpen = showBgPicker || showFontPicker || showSoundPicker || showBulletPicker || showVoiceRecorder || showToolsSheet || showMoodSheet;
  const goBackOne = () => {
    if (showVoiceRecorder) { setShowVoiceRecorder(false); return; }
    if (showToolsSheet)    { setShowToolsSheet(false); return; }
    if (showMoodSheet)     { setShowMoodSheet(false); return; }
    if (showBgPicker)      { setShowBgPicker(false); return; }
    if (showFontPicker)    { setShowFontPicker(false); return; }
    if (showSoundPicker)   { setShowSoundPicker(false); return; }
    if (showBulletPicker)  { setShowBulletPicker(false); return; }
    if (view === 'write')  {
      // Auto-save the draft just like the in-app back button, so stepping back
      // never loses what was typed.
      if (editing && hasContent(editing)) saveEntry(editing, true);
      if (writeFrom === 'read') setView('read'); else back();
      return;
    }
    if (view === 'read' || view === 'insights') { back(); return; }
    if (searchOpen)        { setSearch(''); setSearchOpen(false); return; }
  };
  useBackHandler(view !== 'list' || searchOpen || anyPickerOpen, goBackOne);

  const pickFont = (fontId: string) => {
    setEditing(p => p ? { ...p, font: fontId } : p);
    if (editing && entries.find(x => x.id === editing.id)) {
      onChangeState({ journalEntries: entries.map(x => x.id === editing.id ? { ...x, font: fontId } : x) });
    }
    setShowFontPicker(false);
  };

  // ── Emoji bullet auto-continue ─────────────────────────────────────────
  const handleBodyKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || !bulletEmoji) return;
    e.preventDefault();
    const ta = bodyRef.current;
    if (!ta) return;
    const { selectionStart, selectionEnd } = ta;
    const val = ta.value;
    const lineStart = val.lastIndexOf('\n', selectionStart - 1) + 1;
    const currentLine = val.slice(lineStart, selectionStart);
    if (currentLine.trim() === bulletEmoji || currentLine.trim() === bulletEmoji + ' ') {
      // Empty bullet line — exit bullet mode, remove trailing bullet
      const newVal = val.slice(0, lineStart) + val.slice(selectionEnd);
      setEditing(p => p ? { ...p, body: newVal } : p);
      setCharCount(newVal.length);
      setBulletEmoji(null);
      setTimeout(() => { if (ta) { ta.selectionStart = ta.selectionEnd = lineStart; } }, 0);
    } else {
      const insert = `\n${bulletEmoji} `;
      const newVal = val.slice(0, selectionStart) + insert + val.slice(selectionEnd);
      setEditing(p => p ? { ...p, body: newVal } : p);
      setCharCount(newVal.length);
      const pos = selectionStart + insert.length;
      setTimeout(() => { if (ta) { ta.selectionStart = ta.selectionEnd = pos; ta.scrollTop = ta.scrollHeight; } }, 0);
    }
  };

  const selectBullet = (emoji: string) => {
    const next = bulletEmoji === emoji ? null : emoji;
    setBulletEmoji(next);
    setShowBulletPicker(false);
    if (!next) return;
    const ta = bodyRef.current;
    if (!ta) { setTimeout(() => bodyRef.current?.focus(), 50); return; }
    const { selectionStart } = ta;
    const val = ta.value;
    const lineStart = val.lastIndexOf('\n', selectionStart - 1) + 1;
    const lineEnd = val.indexOf('\n', selectionStart);
    const lineEndPos = lineEnd === -1 ? val.length : lineEnd;
    const currentLine = val.slice(lineStart, lineEndPos);
    if (currentLine.trim() === '') {
      const insert = `${emoji} `;
      const newVal = val.slice(0, lineStart) + insert + val.slice(lineEndPos);
      setEditing(p => p ? { ...p, body: newVal } : p);
      setCharCount(newVal.length);
      const pos = lineStart + insert.length;
      setTimeout(() => { if (ta) { ta.selectionStart = ta.selectionEnd = pos; ta.focus(); } }, 0);
    } else {
      setTimeout(() => ta.focus(), 50);
    }
  };

  // ── Voice recording ──────────────────────────────────────────────────
  const openVoiceRecorder = () => setShowVoiceRecorder(true);

  const removeVoiceNote = () => {
    const id = editing?.voiceNoteId;
    if (id != null && !savedUses(id)) deleteAudio(id).catch(() => {});
    setEditing(p => p ? { ...p, voiceNoteId: undefined, voiceDurationSec: undefined } : p);
  };

  // Close the recorder if the user navigates away from write view
  useEffect(() => {
    if (view !== 'write') setShowVoiceRecorder(false);
  }, [view]);

  // ── Filtered & grouped entries ─────────────────────────────────────────
  const filtered = entries
    .filter(e => filterMood === 'all' || e.mood === filterMood)
    .filter(e => !filterFav || e.isFavorite)
    .filter(e => !search || [e.title, e.body, ...e.tags].some(s => s?.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const grouped = filtered.reduce((acc, entry) => {
    const month = fmtDate(lang, entry.createdAt, { month: 'long', year: 'numeric' });
    (acc[month] = acc[month] || []).push(entry);
    return acc;
  }, {} as Record<string, JournalEntry[]>);

  const isLightMode = (state as any).theme === 'light';
  // Background is PER-ENTRY. When reading or writing an entry, use that entry's own
  // saved bgId. New entries always carry one (seeded in blank()); only legacy entries
  // saved before backgrounds were per-entry lack it, and those fall back to a FIXED
  // default — never the mutable global journalBg, or changing one note's background
  // would bleed onto every note that has none. The global is used only for the list
  // screen and as the default seeded into brand-new entries.
  const DEFAULT_ENTRY_BG = 'ramadan_lantern';
  const activeBgId = (view === 'read' || view === 'write')
    ? ((editing && (editing as any).bgId) || DEFAULT_ENTRY_BG)
    : journalBg;
  const jbg = isLightMode
    ? { id: 'light', label: 'Light', emoji: '☀️', dark: false, css: '#ffffff' }
    : (JOURNAL_BGS.find(b => b.id === activeBgId) || JOURNAL_BGS[0]);
  const tk = isLightMode ? {
    ink:        '#111827',
    inkSub:     '#6b7280',
    chipBg:     'rgba(0,0,0,0.05)',
    chipBorder: 'rgba(0,0,0,0.10)',
    phClass:    'placeholder-black/25',
    borderCol:  'rgba(0,0,0,0.08)',
  } : bgInk(jbg.dark);

  const kawaiiLineCol = jbg.id === 'kawaii_night'
    ? 'rgba(160,130,230,0.14)'
    : jbg.id === 'kawaii_ocean'
    ? 'rgba(74,144,226,0.16)'
    : 'rgba(180,140,100,0.16)';

  const hBg     = isLightMode ? '#ffffff' : '#050505';
  const hBorder = isLightMode ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.08)';
  const hBar    = isLightMode ? '#374151' : 'rgba(255,255,255,0.60)';
  const hIcon   = isLightMode ? '#374151' : 'rgba(255,255,255,0.70)';
  const hText   = isLightMode ? '#111827' : '#ffffff';
  const hChipBg = isLightMode ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
  const hChipBd = isLightMode ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.10)';

  // ── Header component ───────────────────────────────────────────────────
  const Header: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
    <div className="flex items-center gap-3 px-4 pt-4 pb-3 flex-shrink-0" style={{ background: hBg, borderBottom: `1px solid ${hBorder}` }}>
      <button id="hamburger-btn" onClick={onMenuOpen} aria-label={A('القائمة','Menu')}
        className="w-10 h-10 rounded-xl flex flex-col justify-center items-center gap-[5px] cursor-pointer flex-shrink-0 active:scale-95"
        style={{ background: hChipBg, border: `1px solid ${hChipBd}` }}>
        <span className="block w-4.5 h-[2px] rounded-full" style={{ background: hBar }}/>
        <span className="block w-3.5 h-[2px] rounded-full" style={{ background: hBar }}/>
        <span className="block w-4.5 h-[2px] rounded-full" style={{ background: hBar }}/>
      </button>
      <div className="flex-1 flex items-center justify-center gap-1.5">
        {title === 'Journal' ? (
          <>
            <div className="w-5 h-5 rounded-md bg-[#059B52]/20 border border-[#059B52]/40 flex items-center justify-center flex-shrink-0">
              <Icon name="crescent" sz={11} col="#059B52"/>
            </div>
            <h1 className="font-black text-base tracking-tight leading-none" style={{ color: hText }}>{A('يوميّاتي','MY')} <span style={{ color: '#059B52' }}>{A('','JOURNAL')}</span></h1>
          </>
        ) : (
          <h1 className="font-black text-base tracking-tight leading-none" style={{ color: hText }}>{title}</h1>
        )}
      </div>
      {right || (
        <button onClick={back}
          className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0"
          style={{ background: hChipBg, border: `1px solid ${hChipBd}` }}>
          <Icon name="arrow-left" sz={18} col={hIcon}/>
        </button>
      )}
    </div>
  );

  // ── Bg Picker ─────────────────────────────────────────────────────────
  const bgPickerEl = showBgPicker && (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={() => setShowBgPicker(false)}>
      <div className="w-full max-w-[500px] bg-[#0d0d0d] border border-white/10 rounded-3xl p-5 max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full bg-white/15"/></div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🎨</span>
          <div className="flex-1">
            <div className="text-white font-black text-sm">{A('خلفية مريحة','Cozy background')}</div>
            <div className="text-[12px] text-white/40">{A('اختر خلفيتك المفضلة','Choose your favourite background')}</div>
          </div>
          <button onClick={toggleBgSound}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl cursor-pointer active:scale-95 transition-all"
            style={{ background: bgSoundOn ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.05)',
                     border: `1px solid ${bgSoundOn ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.1)'}` }}>
            <span className="text-sm">{bgSoundOn ? '🔊' : '🔇'}</span>
            <span className="text-[12px] font-black" style={{ color: bgSoundOn ? '#8B5CF6' : 'rgba(255,255,255,0.4)' }}>
              {A('أصوات المشهد','Scene sounds')}
            </span>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2.5 max-h-[52vh] overflow-y-auto pr-1 -mr-1">
          {JOURNAL_BGS.map(b => {
            const active = b.id === activeBgId;
            return (
              <button key={b.id}
                onClick={() => pickBg(b.id)}
                className="relative rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all h-20 overflow-hidden"
                style={{ background: b.css, border: active ? '2px solid #8B5CF6' : '1px solid rgba(255,255,255,0.1)', boxShadow: active ? '0 0 16px rgba(139,92,246,0.4)' : 'none' }}>
                <span className="text-xl">{b.emoji}</span>
                <span className="text-[12px] font-black" style={{ color: b.dark ? 'rgba(255,255,255,0.85)' : 'rgba(40,30,20,0.85)' }}>{b.label}</span>
                {active && <span className="absolute top-1 right-1.5 text-[#8B5CF6] text-[12px] font-black">✓</span>}
                {(b as any).anim && <span className="absolute bottom-1 left-1.5 text-[12px] text-white/40 font-bold">✦</span>}
                {(b as any).sound && <span className="absolute bottom-1 right-1.5 text-[12px]" style={{ opacity: 0.65 }}>🔊</span>}
              </button>
            );
          })}
        </div>
        <button onClick={() => setShowBgPicker(false)}
          className="w-full mt-4 py-3 rounded-2xl bg-white/6 border border-white/10 text-white/70 font-black text-xs cursor-pointer active:scale-[0.98]">
          {A('تم','Done')}
        </button>
      </div>
    </div>
  );

  // ── Font Picker ────────────────────────────────────────────────────────
  const fontPickerEl = showFontPicker && (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={() => setShowFontPicker(false)}>
      <div className="w-full max-w-[500px] bg-[#0d0d0d] border border-white/10 rounded-3xl p-5 max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full bg-white/15"/></div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">✍️</span>
          <div>
            <div className="text-white font-black text-sm">{A('الخط','Handwriting & Fonts')}</div>
            <div className="text-[12px] text-white/40">{A('اختر خطاً يعبّر عنك','Choose a font that feels like you')}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
          {FONTS.map(f => {
            const active = selectedFont.id === f.id;
            return (
              <button key={f.id}
                onClick={() => pickFont(f.id)}
                className="rounded-xl px-3 py-2.5 text-left cursor-pointer active:scale-[0.97] transition-all"
                style={{ background: active ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)', border: `1px solid ${active ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.06)'}` }}>
                <div className="text-[12px] font-black uppercase tracking-wider text-white/40">{f.label}</div>
                <div className="text-base text-white/85 truncate mt-0.5" style={{ fontFamily: f.css }}>{f.preview}</div>
              </button>
            );
          })}
        </div>
        <button onClick={() => setShowFontPicker(false)}
          className="w-full mt-4 py-3 rounded-2xl bg-white/6 border border-white/10 text-white/70 font-black text-xs cursor-pointer active:scale-[0.98]">
          {A('تم','Done')}
        </button>
      </div>
    </div>
  );

  // ── Sound Picker ───────────────────────────────────────────────────────
  const soundPickerEl = showSoundPicker && (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setShowSoundPicker(false)}>
      <div className="w-full max-w-[500px] rounded-3xl p-5 max-h-[85vh] overflow-y-auto"
        style={{ background: jbg.dark ? '#0d0d0d' : '#ffffff', border: `1px solid ${tk.borderCol}` }}
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full" style={{ background: tk.inkSub }}/></div>
        <div className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: tk.inkSub }}>🔊 {A('صوت الكتابة','Writing Sound')}</div>
        <div className="flex flex-col gap-2">
          {/* Silence option */}
          <button
            onClick={() => { setWritingSound(null); setShowSoundPicker(false); }}
            className="flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer active:scale-[0.98] transition-all"
            style={{ background: writingSound === null ? `${tk.ink}10` : tk.chipBg, border: `1px solid ${writingSound === null ? tk.ink + '30' : tk.chipBorder}` }}>
            <span className="text-2xl">🔇</span>
            <div className="flex-1 text-left">
              <div className="font-black text-sm" style={{ color: tk.ink }}>{A('صمت','Silence')}</div>
              <div className="text-[12px]" style={{ color: tk.inkSub }}>{A('بدون صوت محيط','No ambient sound')}</div>
            </div>
            {writingSound === null && <span className="text-[12px] font-black" style={{ color: tk.ink }}>✓</span>}
          </button>
          {FOCUS_SOUNDS.map(s => (
            <button key={s.id}
              onClick={() => { setWritingSound(writingSound === s.id ? null : s.id); setShowSoundPicker(false); }}
              className="flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer active:scale-[0.98] transition-all"
              style={{ background: writingSound === s.id ? 'rgba(139,92,246,0.12)' : tk.chipBg, border: `1px solid ${writingSound === s.id ? 'rgba(139,92,246,0.4)' : tk.chipBorder}` }}>
              <span className="text-2xl">{s.emoji}</span>
              <div className="flex-1 text-left">
                <div className="font-black text-sm" style={{ color: tk.ink }}>{s.label}</div>
                <div className="text-[12px]" style={{ color: tk.inkSub }}>{A('صوت محيط متكرر','Looping ambient')}</div>
              </div>
              {writingSound === s.id && <span className="text-[12px] font-black text-[#8B5CF6]">✓ {A('يعزف','Playing')}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Bullet Picker ──────────────────────────────────────────────────────
  const bulletPickerEl = showBulletPicker && (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setShowBulletPicker(false)}>
      <div className="w-full max-w-[500px] rounded-3xl p-5 max-h-[85vh] overflow-y-auto"
        style={{ background: jbg.dark ? '#0d0d0d' : '#ffffff', border: `1px solid ${tk.borderCol}` }}
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full" style={{ background: tk.inkSub }}/></div>
        <div className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: tk.inkSub }}>📝 {A('قائمة رموز النقاط','Emoji Bullet List')}</div>
        <div className="text-[12px] mb-4" style={{ color: tk.inkSub }}>{A('اختر رمزاً — اضغط Enter لمتابعة كل سطر تلقائياً','Pick an emoji — press Enter to auto-continue each new line')}</div>
        {/* Clear option */}
        {bulletEmoji && (
          <button onClick={() => { setBulletEmoji(null); setShowBulletPicker(false); }}
            className="mb-3 text-[12px] font-black px-3 py-1.5 rounded-xl cursor-pointer"
            style={{ background: 'rgba(226,75,74,0.10)', color: '#E24B4A', border: '1px solid rgba(226,75,74,0.2)' }}>
            ✕ {A('مسح وضع النقاط','Clear bullet mode')}
          </button>
        )}
        <div className="grid grid-cols-5 gap-3">
          {BULLET_EMOJIS.map(em => (
            <button key={em} onClick={() => selectBullet(em)}
              className="flex items-center justify-center text-2xl rounded-2xl py-3 cursor-pointer active:scale-90 transition-all"
              style={{ background: bulletEmoji === em ? 'rgba(139,92,246,0.18)' : tk.chipBg, border: `2px solid ${bulletEmoji === em ? '#8B5CF6' : 'transparent'}` }}>
              {em}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const voiceRecorderEl = (
    <VoiceRecorderModal
      isOpen={showVoiceRecorder}
      title={A('ملاحظة صوتية','Voice Note')}
      maxSecs={600}
      onClose={() => setShowVoiceRecorder(false)}
      onAttach={async (blob, durSec) => {
        const oldId = editing?.voiceNoteId;
        const id = Date.now();
        try {
          await saveAudio(id, blob);
        } catch {
          return false; // the recorder shows the error and keeps the recording
        }
        setEditing(p => p ? { ...p, voiceNoteId: id, voiceDurationSec: durSec } : p);
        if (oldId != null && !savedUses(oldId)) deleteAudio(oldId).catch(() => {});
        setShowVoiceRecorder(false);
        return true;
      }}
    />
  );

  // ── Tools bottom sheet (Customize your writing) ──────────────────────────
  const toolCards: { emoji: string; label: string; onTap: () => void; active?: boolean; accent?: string }[] = [
    { emoji: '📷', label: A('إضافة صور','Add Photos'),        onTap: () => { setShowToolsSheet(false); imageInputRef.current?.click(); } },
    { emoji: '🖼️', label: A('تغيير الخلفية','Change Background'), onTap: () => { setShowToolsSheet(false); setShowBgPicker(true); } },
    { emoji: '✍️', label: A('تغيير الخط','Change Font'),        onTap: () => { setShowToolsSheet(false); setShowFontPicker(true); } },
    { emoji: (FOCUS_SOUNDS.find(s => s.id === writingSound)?.emoji) || '🔊', label: A('إضافة صوت','Add Sound'), onTap: () => { setShowToolsSheet(false); setShowSoundPicker(true); }, active: !!writingSound, accent: '#8B5CF6' },
    { emoji: bulletEmoji || '📝', label: A('إضافة نقاط','Add Bullets'), onTap: () => { setShowToolsSheet(false); setShowBulletPicker(true); }, active: !!bulletEmoji, accent: '#8B5CF6' },
    { emoji: editing?.isFavorite ? '🌟' : '⭐', label: A('المفضلة','Favourite'), onTap: () => setEditing(p => p ? { ...p, isFavorite: !p.isFavorite } : p), active: !!editing?.isFavorite, accent: '#FAC775' },
    { emoji: editing?.voiceNoteId != null ? '🎙️' : '🎤', label: A('تسجيل صوتي','Record Voice'), onTap: () => { setShowToolsSheet(false); openVoiceRecorder(); }, active: editing?.voiceNoteId != null, accent: '#1D9E75' },
  ];
  // Tools FAB: a floating + on the middle of the side; tapping it fans the
  // tools out vertically above and below it. Colours follow the entry type and
  // the current background, so it fits every scene.
  const fabAccent = (ENTRY_TYPES.find(t => t.id === (editing as any)?.entryType) || ENTRY_TYPES[0]).color;
  const toolsSheetEl = (
    <>
      {showToolsSheet && (
        <div className="absolute inset-0 z-[5]" style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={() => setShowToolsSheet(false)} />
      )}
      {/* The + sits at the middle of the writing area; opened, the options stack
          vertically above it and the whole column stays centred in the area,
          scrolling when the area is short (keyboard open). */}
      <div className="absolute z-[6] flex flex-col items-end gap-2 overflow-y-auto pointer-events-none"
        style={{ insetInlineEnd: 12, top: 8, bottom: 8, justifyContent: 'safe center' as any }}>
        {showToolsSheet && toolCards.map((t, i) => (
            <button key={i} onClick={t.onTap}
              className="flex items-center gap-2.5 cursor-pointer active:scale-95 animate-fade-in flex-shrink-0 pointer-events-auto">
              <span className="font-bold whitespace-nowrap px-3 py-1.5 rounded-xl"
                style={{ fontSize: 12.5, background: isLightMode ? '#ffffff' : 'rgba(18,18,18,0.92)',
                  color: t.active ? t.accent : tk.ink, border: `1px solid ${t.active ? `${t.accent}66` : tk.chipBorder}`,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35)' }}>
                {t.label}
              </span>
              <span className="flex items-center justify-center rounded-full"
                style={{ width: 44, height: 44, fontSize: 21,
                  background: t.active ? `${t.accent}33` : isLightMode ? '#ffffff' : 'rgba(18,18,18,0.92)',
                  border: `1px solid ${t.active ? `${t.accent}88` : tk.chipBorder}`,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35)' }}>
                {t.emoji}
              </span>
            </button>
          ))}
      <button onClick={() => setShowToolsSheet(v => !v)}
        aria-label={A('الأدوات','Tools')} aria-expanded={showToolsSheet}
        className="flex items-center justify-center rounded-full cursor-pointer active:scale-95 transition-transform flex-shrink-0 pointer-events-auto"
        style={{ width: 54, height: 54, background: fabAccent, color: '#fff',
          boxShadow: `0 6px 22px ${fabAccent}66, 0 2px 6px rgba(0,0,0,0.4)`, border: '1px solid rgba(255,255,255,0.18)' }}>
        <span style={{ fontSize: 30, lineHeight: 1, fontWeight: 300, transition: 'transform .2s',
          transform: showToolsSheet ? 'rotate(45deg)' : 'none' }}>+</span>
      </button>
      </div>
    </>
  );

  // ── Mood & Type bottom sheet (Categorize your entry) ─────────────────────
  const moodSheetEl = showMoodSheet && editing && createPortal((
    <div className="fixed inset-0 z-[80] flex flex-col justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }}
      onClick={(e) => { if (e.target === e.currentTarget) setShowMoodSheet(false); }}>
      <div className="animate-slide-up" style={{ background: '#121212', borderRadius: 24, border: '1px solid rgba(255,255,255,0.08)', maxHeight: '88vh', overflowY: 'auto', padding: '0 18px 18px 18px' }}>
        <div style={{ width: 40, height: 4, borderRadius: 9999, background: 'rgba(255,255,255,0.18)', margin: '12px auto 16px' }} />
        <div className="flex items-center gap-3 mb-5">
          <span style={{ fontSize: 24 }}>🪞</span>
          <div>
            <div className="font-black text-white" style={{ fontSize: 20 }}>{A('الحالة والنوع','Mood & Type')}</div>
            <div className="text-white/45" style={{ fontSize: 13 }}>{A('صنّف تدوينتك','Categorize your entry')}</div>
          </div>
        </div>

        {/* Mood */}
        <div className="text-[12px] font-black uppercase tracking-widest mb-2.5 text-white/40">{A('الحالة','Mood')}</div>
        <div className="flex gap-2 mb-5">
          {MOODS.map(m => (
            <button key={m.id} onClick={() => setEditing(p => p ? { ...p, mood: p.mood === m.id ? undefined : m.id as any } : p)}
              className="flex-1 min-w-0 flex flex-col items-center gap-1.5 py-3 rounded-2xl cursor-pointer active:scale-95 transition-transform"
              style={{ background: editing.mood === m.id ? m.bg : 'rgba(255,255,255,0.04)',
                       border: `1px solid ${editing.mood === m.id ? m.color : 'rgba(255,255,255,0.08)'}` }}>
              <span style={{ fontSize: 22 }}>{m.emoji}</span>
              <span className="font-bold truncate max-w-full" style={{ fontSize: 12, color: editing.mood === m.id ? m.color : 'rgba(255,255,255,0.55)' }}>{mLabel(m.id)}</span>
            </button>
          ))}
        </div>

        {/* Type */}
        <div className="text-[12px] font-black uppercase tracking-widest mb-2.5 text-white/40">{A('النوع','Type')}</div>
        <div className="flex gap-2 flex-wrap mb-5">
          {ENTRY_TYPES.map(et => (
            <button key={et.id} onClick={() => setEditing(p => p ? { ...p, entryType: et.id } : p)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full font-black cursor-pointer active:scale-95 transition-transform"
              style={{ fontSize: 13, background: (editing as any).entryType === et.id ? `${et.color}18` : 'rgba(255,255,255,0.04)',
                       color: (editing as any).entryType === et.id ? et.color : 'rgba(255,255,255,0.6)',
                       border: `1px solid ${(editing as any).entryType === et.id ? et.color : 'rgba(255,255,255,0.08)'}` }}>
              {et.emoji} {eLabel(et.id)}
            </button>
          ))}
        </div>

        {/* Tags */}
        <div className="text-[12px] font-black uppercase tracking-widest mb-2.5 text-white/40">{A('الوسوم','Tags')}</div>
        {editing.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {editing.tags.map(tag => (
              <div key={tag} className="flex items-center gap-1.5 bg-[#8B5CF6]/12 border border-[#8B5CF6]/25 rounded-full px-3 py-1">
                <span className="text-[12px] text-[#8B5CF6] font-bold">#{tag}</span>
                <button onClick={() => setEditing(p => p ? { ...p, tags: p.tags.filter(t => t !== tag) } : p)}
                  className="text-[#8B5CF6]/60 text-sm cursor-pointer leading-none">✕</button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2.5 mb-5">
          <input type="text" placeholder={A('أضف وسماً...','Add tag...')} value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && tagInput.trim()) { setEditing(p => p && !p.tags.includes(tagInput.trim()) ? { ...p, tags: [...p.tags, tagInput.trim()] } : p); setTagInput(''); } }}
            className="flex-1 rounded-2xl px-4 py-3 text-sm outline-none text-white"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}/>
          <button onClick={() => { if (tagInput.trim()) { setEditing(p => p && !p.tags.includes(tagInput.trim()) ? { ...p, tags: [...p.tags, tagInput.trim()] } : p); setTagInput(''); } }}
            className="px-4 rounded-2xl text-[13px] text-[#8B5CF6] font-black cursor-pointer active:scale-95 transition-transform"
            style={{ background: 'rgba(139,92,246,0.14)', border: '1px solid rgba(139,92,246,0.3)' }}>
            + {A('إضافة','Add')}
          </button>
        </div>

        <button onClick={() => setShowMoodSheet(false)}
          className="w-full py-3.5 rounded-2xl font-black text-white/70 cursor-pointer active:scale-[0.99] transition-transform"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', fontSize: 15 }}>
          {A('تم','Done')}
        </button>
      </div>
    </div>
  ), document.body);

  // ════════════════════════════════════════════════════════════════════════
  // WRITE VIEW
  // ════════════════════════════════════════════════════════════════════════
  if (view === 'write' && editing) {
    const entryType = ENTRY_TYPES.find(t => t.id === (editing as any).entryType) || ENTRY_TYPES[0];
    const moodInfo  = MOODS.find(m => m.id === editing.mood);
    const activeSoundInfo = FOCUS_SOUNDS.find(s => s.id === writingSound);
    const canSave = hasContent(editing);


    return (
      <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden" style={{ background: jbg.css, color: tk.ink, paddingTop: 'env(safe-area-inset-top)' }}>
        {(jbg as any).anim && <JournalBgAnim type={(jbg as any).anim}/>}

        {/* Fixed header */}
        <div className="flex items-center gap-3 px-4 pt-4 pb-3 flex-shrink-0 relative z-10" style={{ borderBottom: `1px solid ${tk.borderCol}` }}>
          <button onClick={() => { if (canSave) saveEntry(editing, true); back(); }}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer flex-shrink-0"
            style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
            <Icon name="arrow-left" sz={18} col={tk.ink}/>
          </button>
          <div className="flex-1 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="text-base">{entryType.emoji}</span>
              <span className="font-black text-sm" style={{ color: tk.ink }}>{eLabel(entryType.id)}</span>
              {moodInfo && <span className="text-base">{moodInfo.emoji}</span>}
              {activeSoundInfo && <span className="text-sm">{activeSoundInfo.emoji}</span>}
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: tk.inkSub }}>
              {wc(editing.body)} words · {charCount} chars
              {editing.isDraft && <span className="text-[#FAC775] ms-1">{A('مسودة','draft')}</span>}
              {bulletEmoji && <span className="ml-1 opacity-70">{bulletEmoji} bullets on</span>}
            </div>
          </div>
          {/* Delete in header (small, destructive) — only for existing saved entries */}
          {entries.find(e => e.id === editing.id) ? (
            <button onClick={() => setConfirmDeleteEntry(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer flex-shrink-0 active:scale-90"
              style={{ background: 'rgba(226,75,74,0.08)', border: '1px solid rgba(226,75,74,0.18)' }}>
              <span className="text-base">🗑</span>
            </button>
          ) : (
            <div className="w-10 flex-shrink-0"/>
          )}
        </div>

        {/* Prompt banner */}
        {editing.prompt && (
          <div className="mx-4 mt-3 px-3 py-2.5 rounded-xl flex items-start gap-2.5 flex-shrink-0 relative z-10"
            style={{ background: `${entryType.color}10`, border: `1px solid ${entryType.color}25` }}>
            <span className="text-sm flex-shrink-0">{entryType.emoji}</span>
            <div className="text-[12px] leading-relaxed italic flex-1" style={{ color: `${entryType.color}cc` }}>
              "{editing.prompt}"
            </div>
          </div>
        )}

        {/* Writing area — scrolls freely; toolbar is in-flow below so text is never hidden.
            The wrapper holds the Tools + button at the area's middle-right, so it
            follows the area as it grows or shrinks (keyboard, photos, voice note). */}
        <div className="flex-1 min-h-0 relative z-10 flex flex-col">
        <div className="flex-1 overflow-y-auto px-5 pt-3 pb-4 pe-16 flex flex-col gap-3">
          <input
            ref={titleRef}
            type="text"
            placeholder={A('العنوان — أو ابدأ الكتابة أدناه مباشرةً...','Title — or just start writing below...')}
            value={editing.title}
            onChange={e => setEditing(p => p ? { ...p, title: e.target.value } : p)}
            className={`w-full bg-transparent text-lg font-black outline-none border-none ${tk.phClass}`}
            style={{ color: tk.ink }}
          />
          <textarea
            ref={bodyRef}
            placeholder={editing.prompt ? '' : A('ماذا يدور في ذهنك...',"What's on your mind...")}
            value={editing.body}
            onChange={e => {
              setEditing(p => p ? { ...p, body: e.target.value } : p);
              setCharCount(e.target.value.length);
              growBody();
            }}
            onFocus={() => { setToolbarOpen(false); setIsWriting(true); }}
            onBlur={() => { setToolbarOpen(true); setIsWriting(false); }}
            onKeyDown={handleBodyKeyDown}
            className={`w-full bg-transparent outline-none border-none resize-none leading-[1.8] min-h-[140px] overflow-hidden ${tk.phClass}`}
            style={{ fontFamily: selectedFont.css, fontSize: '16px', lineHeight: '1.85', color: tk.ink, ...(jbg.id?.startsWith('kawaii_') ? { backgroundImage: `repeating-linear-gradient(transparent, transparent 28px, ${kawaiiLineCol} 28px, ${kawaiiLineCol} 29.5px)`, backgroundAttachment: 'local' } : {}) }}
          />

          {/* Attached photos */}
          {editing.images?.length ? (
            <div className="grid grid-cols-3 gap-2">
              {editing.images.map((src, i) => (
                <div key={src + i} className="relative rounded-xl overflow-hidden aspect-square" style={{ border: `1px solid ${tk.chipBorder}` }}>
                  <StoredImage src={src} className="w-full h-full object-cover"/>
                  <button onClick={() => removeImage(i)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center text-white text-[12px] font-black"
                    style={{ background: 'rgba(0,0,0,0.6)' }}>✕</button>
                </div>
              ))}
            </div>
          ) : null}


        </div>
        {toolsSheetEl}
        </div>

        {/* ── Voice note banner — shown when a recording is attached ── */}
        {editing.voiceNoteId != null && (
          <div className="flex-shrink-0 mx-4 mb-2 px-3 py-2.5 rounded-2xl flex flex-col gap-2 relative z-20"
            style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.25)' }}>
            <div className="flex items-center gap-2">
              <span className="text-base">🎙️</span>
              <span className="text-[12px] font-black flex-1" style={{ color: tk.ink }}>
                Voice note {editing.voiceDurationSec != null ? `· ${fmtElapsed(editing.voiceDurationSec)}` : ''}
              </span>
              <button onClick={openVoiceRecorder} className="text-[12px] font-black px-2 py-1 rounded-lg cursor-pointer"
                style={{ color: '#8B5CF6' }}>🔁 {A('إعادة التسجيل','Re-record')}</button>
              <button onClick={removeVoiceNote} className="text-[12px] font-black px-2 py-1 rounded-lg cursor-pointer"
                style={{ color: '#E24B4A' }}>🗑</button>
            </div>
            <VoiceNotePlayer id={editing.voiceNoteId}/>
          </div>
        )}

        {/* Hidden file input for the Tools → Add Photos action */}
        <input ref={imageInputRef} type="file" accept="image/*" multiple hidden
          onChange={e => { addImages(e.target.files); e.currentTarget.value = ''; }} />

        {/* ── Bottom action bar: Tools · Mood & Type, then Save Entry ──
             The editor is nested in <main> (z-1), so the app's bottom tab bar
             (z-50, ~78px tall) draws over this bar and would clip the buttons.
             Pad the bottom past the tab bar + device safe area so Tools/Mood
             and Save sit clear of it and stay easy to tap. */}
        <div className="flex-shrink-0 px-4 pt-2 flex flex-col gap-2.5 relative z-20"
          style={{ borderTop: `1px solid ${tk.borderCol}`, paddingBottom: 'calc(82px + env(safe-area-inset-bottom))' }}>
          <div className="flex gap-2.5">
            <button onClick={() => setShowMoodSheet(true)}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-black cursor-pointer active:scale-[0.98] transition-transform"
              style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}`, color: tk.ink, fontSize: 14 }}>
              🪞 {A('الحالة والنوع','Mood & Type')}
            </button>
          </div>
          <button onClick={() => saveEntry(editing)}
            disabled={!canSave}
            className="w-full py-3.5 rounded-2xl font-black cursor-pointer active:scale-[0.98] transition-transform"
            style={{
              background: canSave ? entryType.color : tk.chipBg,
              color: canSave ? '#fff' : tk.inkSub,
              border: `1px solid ${canSave ? entryType.color : tk.chipBorder}`,
              opacity: canSave ? 1 : 0.5, fontSize: 15,
              boxShadow: canSave ? `0 4px 16px ${entryType.color}44` : 'none',
            }}>
            {entryType.emoji} {A('حفظ','Save Entry')}
          </button>
        </div>

        {moodSheetEl}
        {bgPickerEl}
        {fontPickerEl}
        {soundPickerEl}
        {bulletPickerEl}
        {voiceRecorderEl}
        {confirmDeleteEntry && (
          <ConfirmDialog
            title={A('حذف هذه التدوينة؟','Delete this entry?')}
            message={A("لا يمكن استرداد هذه التدوينة بعد حذفها.","This journal entry can't be recovered once deleted.")}
            onConfirm={() => { deleteEntry(editing.id); setConfirmDeleteEntry(false); }}
            onCancel={() => setConfirmDeleteEntry(false)}
          />
        )}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // READ VIEW
  // ════════════════════════════════════════════════════════════════════════
  if (view === 'read' && editing) {
    const mood    = MOODS.find(m => m.id === editing.mood);
    const type    = ENTRY_TYPES.find(t => t.id === (editing as any).entryType);
    const accentC = mood?.color || type?.color || '#8B5CF6';

    return (
      <div className="cozy-surface flex flex-col h-full overflow-hidden relative"
        style={{ background: jbg.id?.startsWith('kawaii_') ? (jbg.dark ? '#050505' : '#f8f4ee') : jbg.css, color: tk.ink, '--ink': tk.ink, '--ink-sub': tk.inkSub } as any}>
        {(jbg as any).anim && !jbg.id?.startsWith('kawaii_') && <JournalBgAnim type={(jbg as any).anim}/>}

        <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 flex-shrink-0 relative z-10"
          style={{ borderBottom: `1px solid ${tk.borderCol}` }}>
          <button onClick={back}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer flex-shrink-0"
            style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
            <Icon name="arrow-left" sz={18} col={tk.ink}/>
          </button>
          <div className="flex-1 text-center text-sm font-black truncate" style={{ color: tk.ink }}>
            {editing.title || fmtSm(editing.createdAt)}
          </div>
          <div className="flex gap-1.5 flex-shrink-0">
            <button onClick={() => setShowBgPicker(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer text-base active:scale-95"
              style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
              {jbg.emoji}
            </button>
            <button onClick={() => {
                const e = entries.find(x => x.id === editing.id);
                if (e) onChangeState({ journalEntries: entries.map(x => x.id === editing.id ? { ...x, isFavorite: !x.isFavorite } : x) });
                setEditing(p => p ? { ...p, isFavorite: !p.isFavorite } : p);
              }}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer text-base"
              style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
              {editing.isFavorite ? '⭐' : '☆'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-4 relative z-10">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-white/5">
            {mood && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold"
                style={{ background: mood.bg, color: mood.color }}>
                {mood.emoji} {mood.label}
              </div>
            )}
            {type && (
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-black"
                style={{ background: `${type.color}15`, color: type.color }}>
                {type.emoji} {eLabel(type.id)}
              </div>
            )}
            <span className="text-[12px] text-white/25 ml-auto">{fmt(editing.createdAt)} · {editing.wordCount}w</span>
          </div>

          <div className="px-5 pt-4">
            {editing.title && (
              <h1 className="text-2xl font-black mb-4 leading-tight" style={{ fontFamily: selectedFont.css, color: tk.ink }}>
                {editing.title}
              </h1>
            )}
            {editing.prompt && (
              <div className="mb-4 px-3 py-2.5 rounded-xl flex gap-2 items-start"
                style={{ background: `${accentC}08`, borderLeft: `2px solid ${accentC}40` }}>
                <div className="text-xs italic leading-relaxed" style={{ color: tk.inkSub }}>"{editing.prompt}"</div>
              </div>
            )}
            <div className="text-[15px] leading-[1.85] whitespace-pre-wrap pb-4"
              style={{ fontFamily: selectedFont.css, color: tk.ink }}>
              {editing.body}
            </div>
            {editing.images?.length ? (
              <div className="grid grid-cols-2 gap-2 pb-4">
                {editing.images.map((src, i) => (
                  <StoredImage key={src + i} src={src} className="w-full rounded-xl" style={{ border: `1px solid ${tk.chipBorder}` }}/>
                ))}
              </div>
            ) : null}
            {editing.voiceNoteId != null && (
              <div className="mb-4 px-3 py-3 rounded-xl flex flex-col gap-2"
                style={{ background: `${accentC}08`, border: `1px solid ${accentC}25` }}>
                <div className="text-[12px] font-black flex items-center gap-1.5" style={{ color: accentC }}>
                  🎙️ Voice note {editing.voiceDurationSec != null ? `· ${fmtElapsed(editing.voiceDurationSec)}` : ''}
                </div>
                <VoiceNotePlayer id={editing.voiceNoteId}/>
              </div>
            )}
            {editing.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-4 border-t border-white/5">
                {editing.tags.map(tag => (
                  <span key={tag} className="text-[12px] font-bold text-white/35 bg-white/5 rounded-full px-2.5 py-1">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {/* Edit + Delete — side by side at the bottom for easy access */}
        <div className="flex-shrink-0 px-4 pb-5 pt-2 relative z-10 flex gap-2.5">
          <button onClick={() => { setWriteFrom('read'); setView('write'); }}
            className="flex-[2] py-4 rounded-2xl font-black text-sm cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            style={{ background: `${accentC}18`, border: `1px solid ${accentC}40`, color: accentC,
                     boxShadow: `0 4px 20px ${accentC}30` }}>
            ✏️ {A('تعديل','Edit Entry')}
          </button>
          <button onClick={() => setConfirmDeleteEntry(true)}
            className="flex-1 py-4 rounded-2xl font-black text-sm cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            style={{ background: 'rgba(226,75,74,0.12)', border: '1px solid rgba(226,75,74,0.4)', color: '#E24B4A' }}>
            🗑 {A('حذف','Delete')}
          </button>
        </div>

        {confirmDeleteEntry && (
          <ConfirmDialog
            title={A('حذف هذه التدوينة؟','Delete this entry?')}
            message={A("لا يمكن استرداد هذه التدوينة بعد حذفها.","This journal entry can't be recovered once deleted.")}
            onConfirm={() => { deleteEntry(editing.id); setConfirmDeleteEntry(false); }}
            onCancel={() => setConfirmDeleteEntry(false)}
          />
        )}

        {bgPickerEl}
        {fontPickerEl}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // INSIGHTS VIEW
  // ════════════════════════════════════════════════════════════════════════
  if (view === 'insights') {
    const totalWords = entries.reduce((s, e) => s + e.wordCount, 0);
    const avgWords   = entries.length ? Math.round(totalWords / entries.length) : 0;
    const favCount   = entries.filter(e => e.isFavorite).length;

    const last30 = Array.from({ length: 30 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const ymd   = localYmd(d);
      const count = entries.filter(e => localYmd(e.createdAt) === ymd).length;
      const mood  = entries.find(e => localYmd(e.createdAt) === ymd)?.mood;
      return { ymd, count, mood, label: d.getDate().toString() };
    });

    const moodBreakdown = MOODS.map(m => ({
      ...m,
      count: entries.filter(e => e.mood === m.id).length,
    })).sort((a, b) => b.count - a.count);

    const typeBreakdown = ENTRY_TYPES.map(et => ({
      ...et,
      count: entries.filter(e => (e as any).entryType === et.id).length,
    })).sort((a, b) => b.count - a.count);

    return (
      <div className="flex flex-col h-full overflow-hidden bg-[#050505] text-white">
        <Header title={A('رؤى','Insights')} right={
          <button onClick={() => setView('list')}
            className="w-10 h-10 bg-white/6 border border-white/10 rounded-xl flex items-center justify-center cursor-pointer">
            <Icon name="arrow-left" sz={18} col={hIcon}/>
          </button>
        }/>
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              { emoji: '📔', val: N(entries.length),                 label: A('كل التدوينات','Total Entries'), col: '#8B5CF6' },
              { emoji: '🔥', val: A(`${N(streak)} يوم`, `${streak}d`), label: A('سلسلة الكتابة','Writing Streak'), col: '#E24B4A' },
              { emoji: '✍️', val: N(totalWords.toLocaleString()),     label: A('مجموع الكلمات','Total Words'),   col: '#1D9E75' },
              { emoji: '📖', val: A(`${N(avgWords)} كلمة`, `${avgWords}w`), label: A('متوسط التدوينة','Avg per Entry'), col: '#FAC775' },
              { emoji: '⭐', val: N(favCount),                        label: A('المفضلة','Favorites'),        col: '#FAC775' },
              { emoji: '🏷️', val: N([...new Set(entries.flatMap(e => e.tags))].length), label: A('الوسوم','Unique Tags'), col: '#3B82F6' },
            ].map(s => (
              <div key={s.label} className="bg-white/3 border border-white/8 rounded-2xl p-3">
                <div className="text-2xl mb-1">{s.emoji}</div>
                <div className="font-black text-xl leading-none" style={{ color: s.col }}>{s.val}</div>
                <div className="text-[12px] text-white/30 mt-1 uppercase tracking-wide">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-white/3 border border-white/8 rounded-2xl p-4">
            <div className="text-[12px] font-black text-white/40 uppercase tracking-widest mb-3">{A('نشاط ٣٠ يومًا','30-Day Activity')}</div>
            <div className="grid grid-cols-10 gap-1">
              {last30.map((day, i) => {
                const moodObj = MOODS.find(m => m.id === day.mood);
                const bg = day.count > 0 ? (moodObj?.color || '#8B5CF6') : 'rgba(255,255,255,0.05)';
                return <div key={i} className="aspect-square rounded-md" style={{ background: bg, opacity: day.count > 0 ? 0.9 : 1 }} title={`${day.ymd}: ${day.count} entries`}/>;
              })}
            </div>
            <div className="flex gap-3 mt-2">
              {MOODS.map(m => (
                <span key={m.id} className="flex items-center gap-1 text-[12px] text-white/25">
                  <span className="w-2 h-2 rounded-sm" style={{ background: m.color }}/> {m.label}
                </span>
              ))}
            </div>
          </div>

          {entries.some(e => e.mood) && (
            <div className="bg-white/3 border border-white/8 rounded-2xl p-4">
              <div className="text-[12px] font-black text-white/40 uppercase tracking-widest mb-3">{A('توزيع المزاج','Mood Breakdown')}</div>
              <div className="flex flex-col gap-2.5">
                {moodBreakdown.filter(m => m.count > 0).map(m => (
                  <div key={m.id} className="flex items-center gap-3">
                    <span className="text-xl w-7 flex-shrink-0">{m.emoji}</span>
                    <div className="flex-1">
                      <div className="h-2.5 bg-white/6 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.round(m.count/entries.length*100)}%`, background: m.color }}/>
                      </div>
                    </div>
                    <span className="text-[12px] font-black text-white/40 w-6 text-right">{m.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {typeBreakdown.some(et => et.count > 0) && (
            <div className="bg-white/3 border border-white/8 rounded-2xl p-4">
              <div className="text-[12px] font-black text-white/40 uppercase tracking-widest mb-3">{A('عمَّ تكتب','What You Write About')}</div>
              <div className="flex flex-col gap-2">
                {typeBreakdown.filter(et => et.count > 0).map(et => (
                  <div key={et.id} className="flex items-center gap-2">
                    <span className="text-base w-6">{et.emoji}</span>
                    <span className="text-xs text-white/60 flex-1">{et.label}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/6 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.round(et.count/entries.length*100)}%`, background: et.color }}/>
                      </div>
                      <span className="text-[12px] text-white/35 font-black w-4 text-right">{et.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // LIST VIEW — animated scene background + streak-chain + micro-interactions
  // ════════════════════════════════════════════════════════════════════════

  const EMPTY_LINES = [
    { en: 'Your story starts with just one sentence.', ar: 'قصتك تبدأ بجملة واحدة فقط.' },
    { en: 'Future you will want to read this moment.', ar: 'أنت في المستقبل سيود قراءة هذه اللحظة.' },
    { en: 'Even three words count. Start small.', ar: 'حتى ثلاث كلمات تُحتسب. ابدأ صغيراً.' },
    { en: 'No one is grading this. Just be honest.', ar: 'لا أحد يقيّم هذا. كن صادقاً فقط.' },
    { en: 'The best time to write is right now.', ar: 'أفضل وقت للكتابة هو الآن.' },
  ];
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const emptyLine = EMPTY_LINES[dayOfYear % EMPTY_LINES.length];

  let flatIndex = 0;

  // Diary list uses a plain dark background; the To Do List picks up the chosen
  // journal scene theme so it feels cozy like the rest of the journal.
  const listTk = isLightMode
    ? { ink: '#111827', inkSub: '#6b7280', chipBg: 'rgba(0,0,0,0.05)', chipBorder: 'rgba(0,0,0,0.10)', phClass: 'placeholder-black/25', borderCol: 'rgba(0,0,0,0.08)' }
    : bgInk(true);
  // Diary keeps its plain-dark (or light) tokens.
  const hdrTk = listTk;

  return (
    <div className="relative flex flex-col h-full overflow-hidden"
      style={{ background: isLightMode ? '#ffffff' : '#050505', color: '#ffffff' }}>

      <div className="relative z-10 flex flex-col h-full overflow-hidden">

        {/* Header — translucent, matches the chosen scene */}
        <div className="flex items-center gap-3 px-4 pt-4 pb-3 flex-shrink-0">
          <button id="hamburger-btn" onClick={onMenuOpen} aria-label={A('القائمة','Menu')}
            className="w-10 h-10 rounded-xl flex flex-col justify-center items-center gap-[5px] cursor-pointer flex-shrink-0 active:scale-95 backdrop-blur-sm"
            style={{ background: hdrTk.chipBg, border: `1px solid ${hdrTk.chipBorder}` }}>
            <span className="block w-4.5 h-[2px] rounded-full" style={{ background: hdrTk.ink }}/>
            <span className="block w-3.5 h-[2px] rounded-full" style={{ background: hdrTk.ink }}/>
            <span className="block w-4.5 h-[2px] rounded-full" style={{ background: hdrTk.ink }}/>
          </button>
          <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0">
            <div className="w-5 h-5 rounded-md bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center flex-shrink-0">
              <Icon name="notebook" sz={11} col="#8B5CF6"/>
            </div>
            <h1 className="font-black text-base tracking-tight leading-none truncate" style={{ color: hdrTk.ink }}>
              {T('tab_journal_h1')}<span className="text-[#8B5CF6]">{T('tab_journal_h2')}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {(
              <button onClick={() => { if (showSearch) { setSearchOpen(false); setSearch(''); } else { setSearchOpen(true); } }} aria-label={A('البحث في التدوينات','Search entries')}
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0 backdrop-blur-sm"
                style={{ background: hdrTk.chipBg, border: `1px solid ${hdrTk.chipBorder}` }}>
                <Icon name="search" sz={16} col={hdrTk.ink}/>
              </button>
            )}
          </div>
        </div>


        {/* ── MY DIARY mode ── */}
        <>
        <button onClick={onPlanner}
          className="mx-4 mb-2 p-3 flex items-center gap-3 rounded-xl text-start cursor-pointer active:scale-[0.98] flex-shrink-0 bg-[#8B5CF6]/12 border border-[#8B5CF6]/20">
          <Icon name="notebook" sz={20} col="#8B5CF6"/>
          <div>
            <div className="text-sm font-black text-[#8B5CF6]">{A('المخططات واليوميات','Planners & diaries')}</div>
            <div className="text-xs" style={{ color: listTk.inkSub }}>{A('صفحات جاهزة للكتابة والتلوين','Designed pages to write in, tick and decorate')}</div>
          </div>
        </button>

        {/* Search bar */}
        {showSearch && (
          <div className="px-4 pb-2 flex-shrink-0">
            <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 backdrop-blur-sm"
              style={{ background: listTk.chipBg, border: `1px solid ${listTk.chipBorder}` }}>
              <Icon name="search" sz={14} col={listTk.inkSub}/>
              <input type="text" placeholder={A('ابحث في التدوينات...','Search entries...')}
                value={search} onChange={e => setSearch(e.target.value)} autoFocus
                className={`flex-1 bg-transparent text-sm outline-none ${listTk.phClass}`}
                style={{ color: listTk.ink }}/>
              {showSearch && <button onClick={() => { setSearch(''); setSearchOpen(false); }} className="text-xs cursor-pointer" style={{ color: listTk.inkSub }}>✕</button>}
            </div>
          </div>
        )}

        {/* Entries */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 pt-2 pb-28 flex flex-col gap-5">
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center gap-3" style={{ minHeight: '60vh' }}>
                <div className="text-5xl" style={{ animation: 'jFloatY 3s ease-in-out infinite' }}>
                  {entries.length === 0 ? '📔' : '🔍'}
                </div>
                <div className="font-black text-sm" style={{ color: listTk.ink }}>
                  {entries.length === 0 ? A('لا توجد تدوينات بعد','No entries yet') : A('لا يوجد ما يطابق','Nothing matches')}
                </div>
                <div className="text-xs max-w-[240px]" style={{ color: listTk.inkSub }}>
                  {entries.length === 0 ? A(emptyLine.ar, emptyLine.en) : A('امسح البحث لرؤية الكل','Clear search to see all')}
                </div>
                {entries.length === 0 && (
                  <div className="text-[12px] font-black px-3 py-1.5 rounded-full mt-1"
                    style={{ background: listTk.chipBg, border: `1px solid ${listTk.chipBorder}`, color: listTk.ink }}>
                    {A('اضغط + للبدء','Tap + to begin')}
                  </div>
                )}
              </div>
            )}
            {Object.entries(grouped).map(([month, monthEntries]) => (
              <div key={month}>
                <div className="flex items-center gap-2 mb-2.5">
                  <div className="h-px flex-1" style={{ background: listTk.borderCol }}/>
                  <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: listTk.inkSub }}>{month}</span>
                  <div className="h-px flex-1" style={{ background: listTk.borderCol }}/>
                </div>
                <div className="flex flex-col gap-2">
                  {monthEntries.map(entry => {
                    const cardIndex = flatIndex++;
                    return (
                      <EntryCard key={entry.id}
                        entry={entry}
                        index={cardIndex}
                        onRead={() => { setEditing(entry); setView('read'); }}
                        onEdit={() => { setWriteFrom('list'); setEditing(entry); setView('write'); }}
                        light={isLightMode}
                        onToggleFav={() => onChangeState({ journalEntries: entries.map(x => x.id === entry.id ? { ...x, isFavorite: !x.isFavorite } : x) })}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAB popup menu */}
        {showFabMenu && (
          <div className="absolute inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-md p-5"
            onClick={() => { setShowFabMenu(false); setFabView('entries'); }}>
            <div className="w-full max-w-xs max-h-[85vh] overflow-y-auto bg-[#0a0a0a]/95 border border-white/10 rounded-3xl p-5 flex flex-col gap-3 shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
              onClick={e => e.stopPropagation()}>
              <div className="text-center mb-1">
                <h3 className="font-black text-base text-white">{fabView === 'templates' ? '✨ Choose a Template' : 'New Journal Entry'}</h3>
                <p className="text-[12px] text-white/40 mt-0.5 font-medium">{fabView === 'templates' ? 'Animated scenes + pre-filled structure' : 'What do you want to write?'}</p>
              </div>

              {fabView === 'entries' && (<>
                {FAB_ENTRIES.map((entry, i) => (
                  <button key={i}
                    onClick={() => { setShowFabMenu(false); setFabView('entries'); openNew(entry.withPrompt, entry.type); }}
                    className="group w-full bg-[#111] border border-white/6 rounded-2xl p-3.5 text-left cursor-pointer transition-all active:scale-[0.98] flex gap-3.5 items-center"
                    style={{ ['--hover-border' as any]: `${entry.color}40` }}
                    onTouchStart={e => (e.currentTarget.style.borderColor = `${entry.color}40`)}
                    onTouchEnd={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)')}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 transition-transform duration-300 group-active:scale-105"
                      style={{ background: `${entry.color}10`, border: `1px solid ${entry.color}20` }}>
                      {entry.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-black text-xs text-white">{entry.label}</h4>
                      <p className="text-[12px] text-white/40 font-medium leading-normal mt-0.5">{entry.desc}</p>
                    </div>
                  </button>
                ))}
                <button onClick={() => setFabView('templates')}
                  className="w-full bg-[#111] border border-white/10 rounded-2xl p-3.5 text-left cursor-pointer active:scale-[0.98] flex gap-3.5 items-center"
                  style={{ borderColor: 'rgba(139,92,246,0.25)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.22)' }}>✨</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-xs text-white">{A('قوالب متحركة','Animated Templates')}</h4>
                    <p className="text-[12px] text-white/40 font-medium leading-normal mt-0.5">{A('مشاهد كتابة متحركة جاهزة','Pre-designed animated writing scenes')}</p>
                  </div>
                  <span className="text-white/30 text-xs">›</span>
                </button>
              </>)}

              {fabView === 'templates' && (<>
                {JOURNAL_TEMPLATES.map(tmpl => (
                  <button key={tmpl.id}
                    onClick={() => { setShowFabMenu(false); setFabView('entries'); openNew(false, 'reflection', tmpl.body(), tmpl.bgId); }}
                    className="w-full rounded-2xl overflow-hidden cursor-pointer active:scale-[0.98] transition-all relative text-left"
                    style={{ height: 110, border: `1px solid ${tmpl.color}30` }}>
                    <div className="absolute inset-0" style={{ background: (JOURNAL_BGS.find(b => b.id === tmpl.bgId) || JOURNAL_BGS[0]).css }}/>
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                      <JournalBgAnim type={tmpl.anim}/>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"/>
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{tmpl.emoji}</span>
                        <div>
                          <div className="font-black text-[12px] text-white leading-tight">{tmpl.label}</div>
                          <div className="text-[12px] text-white/55 mt-0.5">{tmpl.sub}</div>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
                <button onClick={() => setFabView('entries')} className="w-full py-2.5 bg-white/5 border border-white/8 rounded-xl font-bold text-[12px] text-white/60 cursor-pointer">{A('→ رجوع','← Back')}</button>
              </>)}

              <button onClick={() => { setShowFabMenu(false); setFabView('entries'); }}
                className="w-full py-2.5 bg-white/5 border border-white/8 rounded-xl font-bold text-[12px] text-white/60 cursor-pointer transition-all text-center">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* FAB is handled by the app-level nav bar */}
        </>
      </div>

      <style>{`
        @keyframes jFadeDown   { 0%{opacity:0; transform:translateY(-10px)} 100%{opacity:1; transform:translateY(0)} }
        @keyframes jFadeUp     { 0%{opacity:0; transform:translateY(14px)} 100%{opacity:1; transform:translateY(0)} }
        @keyframes jPopIn      { 0%{opacity:0; transform:scale(0.6)} 100%{opacity:1; transform:scale(1)} }
        @keyframes jStarPop    { 0%{transform:scale(1) rotate(0deg)} 35%{transform:scale(1.6) rotate(-18deg)} 65%{transform:scale(0.9) rotate(10deg)} 100%{transform:scale(1) rotate(0deg)} }
        @keyframes jFlamePulse { 0%,100%{ filter:drop-shadow(0 0 0px rgba(226,75,74,0)) } 50%{ filter:drop-shadow(0 0 6px rgba(226,75,74,0.9)) } }
        @keyframes jFloatY     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        /* Attention pulse so users discover the To Do List tab */
        /* "Tap to expand stats" hint — the chevron badge bounces + glows */
        @keyframes jStatsHint  { 0%,100%{ transform:translateY(0); box-shadow:0 0 0 0 rgba(139,92,246,0.0) } 50%{ transform:translateY(3px); box-shadow:0 0 0 4px rgba(139,92,246,0.35) } }
      `}</style>
    </div>
  );
};

export default JournalTab;
