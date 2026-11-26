import '../journalFonts';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AppState, JournalEntry, JournalMood } from '../types';
import { Icon } from './Icons';
import { ConfirmDialog } from './ConfirmDialog';
import { getTodayYMD } from '../utils';
import { playCoinSound, startFocusSound, stopFocusSound } from '../utils/audio';
import { startJournalAmbience, stopJournalAmbience, type AmbienceKind } from '../utils/journalAmbience';
import { t, arHelper, numHelper, uiLang, fmtDate, type LangCode } from '../i18n';

// Module-level lists follow the current UI language through getters.
const L = (en: string, ar: string) => (uiLang() === 'ar' ? ar : en);
import { getAudioUrl, saveAudio, deleteAudio } from '../utils/audioStorage';
import { VoiceRecorderModal } from './VoiceRecorderModal';
import { TodoList } from './TodoList';
import { useBackHandler } from '../hooks/useBackHandler';

interface JournalProps {
  state:         AppState;
  onChangeState: (update: Partial<AppState>) => void;
  onNavigate:    (screen: any) => void;
  onMenuOpen:    () => void;
  triggerNew?:   number;
}

// ── 20 Curated Fonts ──────────────────────────────────────────────────────
const FONTS = [
  { id: 'playfair',     label: 'Playfair',      css: "'Playfair Display', serif",     preview: 'The truth unfolds...' },
  { id: 'crimson',      label: 'Crimson',        css: "'Crimson Pro', serif",          preview: 'Deep thoughts...' },
  { id: 'lora',         label: 'Lora',           css: "'Lora', serif",                 preview: 'Every moment...' },
  { id: 'merriweather', label: 'Merriweather',   css: "'Merriweather', serif",         preview: 'I remember...' },
  { id: 'cardo',        label: 'Cardo',           css: "'Cardo', serif",                preview: 'In reflection...' },
  { id: 'im_fell',      label: 'IM Fell',        css: "'IM Fell English', serif",      preview: 'Ancient wisdom...' },
  { id: 'libre',        label: 'Libre',           css: "'Libre Baskerville', serif",    preview: 'Clarity found...' },
  { id: 'josefin',      label: 'Josefin',         css: "'Josefin Slab', serif",         preview: 'Structured mind...' },
  { id: 'dancing',      label: 'Dancing',         css: "'Dancing Script', cursive",     preview: 'Flow freely...' },
  { id: 'satisfy',      label: 'Satisfy',         css: "'Satisfy', cursive",            preview: 'Beautiful chaos...' },
  { id: 'caveat',       label: 'Caveat',          css: "'Caveat', cursive",             preview: 'Raw and honest...' },
  { id: 'lobster',      label: 'Lobster',         css: "'Lobster', cursive",            preview: 'Bold strokes...' },
  { id: 'amatic',       label: 'Amatic',          css: "'Amatic SC', cursive",          preview: 'HAND DRAWN SOUL...' },
  { id: 'pacifico',     label: 'Pacifico',        css: "'Pacifico', cursive",           preview: 'Cool vibes...' },
  { id: 'special',      label: 'Typewriter',     css: "'Special Elite', cursive",       preview: 'Old typewriter...' },
  { id: 'permanent',    label: 'Marker',          css: "'Permanent Marker', cursive",   preview: 'Marked for life...' },
  { id: 'indie',        label: 'Indie',           css: "'Indie Flower', cursive",       preview: 'Playful thoughts...' },
  { id: 'cutive',       label: 'Mono',            css: "'Cutive Mono', monospace",      preview: 'Code-like clarity...' },
  { id: 'space',        label: 'Space Mono',     css: "'Space Mono', monospace",        preview: 'Terminal mind...' },
  { id: 'courier',      label: 'Courier',         css: "'Courier Prime', monospace",    preview: 'Classic press...' },
];

// ── Cozy writing backgrounds ─────────────────────────────────────────────
// `sound` = matching scene ambience (see utils/journalAmbience.ts):
// crickets/fire/wind/ocean/dream are synthesized offline; rain/birds/storm
// reuse the bundled recordings.
const JOURNAL_BGS = [
  // ── Islamic animated backgrounds ─────────────────────────────────────────
  { id: 'mosque_night',    get label() { return L("Mosque Night", "ليلة المسجد"); },    emoji: '🕌', dark: true, anim: 'mosque_night',    sound: 'wind',  css: 'linear-gradient(180deg,#050b1c 0%,#071232 50%,#030614 100%)' },
  { id: 'crescent_glow',   get label() { return L("Crescent & Stars", "الهلال والنجوم"); },emoji: '🌙', dark: true, anim: 'crescent_glow',                   css: 'linear-gradient(180deg,#040a1a 0%,#07102a 55%,#02050f 100%)' },
  { id: 'ramadan_lantern', get label() { return L("Ramadan Lanterns", "فوانيس رمضان"); },emoji: '🏮', dark: true, anim: 'ramadan_lantern', sound: 'wind',  css: 'linear-gradient(180deg,#140a04 0%,#24120a 50%,#0b0502 100%)' },
  { id: 'kaaba_tawaf',     get label() { return L("Kaaba", "الكعبة"); },           emoji: '🕋', dark: true, anim: 'kaaba_tawaf',                     css: 'linear-gradient(180deg,#0a0a12 0%,#111018 55%,#050507 100%)' },
  { id: 'geo_pattern',     get label() { return L("Islamic Pattern", "زخرفة إسلامية"); }, emoji: '✦',  dark: true, anim: 'geo_pattern',                     css: 'linear-gradient(180deg,#071814 0%,#0a241c 55%,#04100c 100%)' },
  { id: 'bismillah',       get label() { return L("Bismillah", "البسملة"); },       emoji: '﷽',  dark: true, anim: 'bismillah',                       css: 'linear-gradient(180deg,#0a0e24 0%,#0d1430 55%,#05070f 100%)' },
  { id: 'fajr_dawn',       get label() { return L("Fajr Dawn", "الفجر"); },       emoji: '🌄', dark: true, anim: 'fajr_dawn',       sound: 'wind',  css: 'linear-gradient(180deg,#1a1033 0%,#4a2740 45%,#b5633f 100%)' },
  { id: 'desert_night',    get label() { return L("Desert Night", "ليلة الصحراء"); },    emoji: '🏜️', dark: true, anim: 'desert_night',    sound: 'wind',  css: 'linear-gradient(180deg,#060a1e 0%,#0c1230 50%,#1a1430 100%)' },
  { id: 'palm_oasis',      get label() { return L("Palm Oasis", "واحة النخيل"); },      emoji: '🌴', dark: true, anim: 'palm_oasis',                      css: 'linear-gradient(180deg,#051226 0%,#0a2038 55%,#04101c 100%)' },
  { id: 'nur_light',       get label() { return L("Divine Light", "نور"); },    emoji: '✨', dark: true, anim: 'nur_light',                       css: 'linear-gradient(180deg,#0a0d1e 0%,#10132e 55%,#05060f 100%)' },
  { id: 'green_dome',      get label() { return L("Green Dome", "القبة الخضراء"); },      emoji: '🕌', dark: true, anim: 'green_dome',      sound: 'wind',  css: 'linear-gradient(180deg,#04140e 0%,#06231a 55%,#020e09 100%)' },
  // ── Featured first ───────────────────────────────────────────────────────
  { id: 'snowfall',     get label() { return L("Snowfall", "تساقط الثلج"); },     emoji: '❄️',  dark: true,  anim: 'snow',         sound: 'wind',     css: 'linear-gradient(180deg,#11161f 0%,#0e131c 60%,#080a10 100%)' },
  { id: 'rose_petals',  get label() { return L("Rose Garden", "حديقة الورد"); },  emoji: '🌹',  dark: true,  anim: 'rose_petals',  css: 'linear-gradient(180deg,#1a0a12 0%,#2d1020 55%,#120609 100%)' },
  { id: 'moonlit',      get label() { return L("Moonlit", "ضوء القمر"); },      emoji: '🌙',  dark: true,  anim: 'moon',         css: 'linear-gradient(180deg,#0b1024 0%,#0a0e1c 60%,#06070f 100%)' },
  { id: 'rainynight',   get label() { return L("Rainy Night", "ليلة ممطرة"); },  emoji: '🌧️', dark: true,  anim: 'rain',         sound: 'rain',     css: 'linear-gradient(180deg,#0c1622 0%,#0b1320 60%,#070b12 100%)' },
  { id: 'starry',       get label() { return L("Starry", "سماء النجوم"); },       emoji: '✨',  dark: true,  anim: 'stars',        css: 'linear-gradient(180deg,#0a0d1f 0%,#0d1024 55%,#06070f 100%)' },
  { id: 'embers',       get label() { return L("Embers", "جمر"); },       emoji: '🔥',  dark: true,  anim: 'embers',       sound: 'fire',     css: 'linear-gradient(180deg,#241108 0%,#37160c 50%,#150803 100%)' },
  { id: 'aurora',       get label() { return L("Aurora", "الشفق القطبي"); },       emoji: '🌌',  dark: true,  anim: 'aurora',       css: 'linear-gradient(180deg,#061218 0%,#081a18 50%,#050f0e 100%)' },
  { id: 'sakura',       get label() { return L("Sakura", "زهر الكرز"); },       emoji: '🌸',  dark: false, anim: 'sakura',       sound: 'birds',    css: 'linear-gradient(180deg,#f9eaf0 0%,#f3dde8 50%,#eed4e2 100%)' },
  { id: 'lightning',    get label() { return L("Storm", "عاصفة"); },        emoji: '⛈️', dark: true,  anim: 'lightning',    sound: 'storm',    css: 'linear-gradient(180deg,#0d1018 0%,#0b0e16 50%,#060810 100%)' },
  { id: 'mist',         get label() { return L("Mist", "ضباب"); },         emoji: '🌫️', dark: true,  anim: 'mist',         sound: 'wind',     css: 'linear-gradient(180deg,#141820 0%,#10141c 50%,#0a0d14 100%)' },
  // ── New girly animated backgrounds ──────────────────────────────────────
  { id: 'hearts',       get label() { return L("Sweet Love", "مودّة"); },   emoji: '💕',  dark: false, anim: 'hearts',       css: 'linear-gradient(180deg,#fff0f5 0%,#fce4ed 55%,#f8d0e0 100%)' },
  { id: 'glitter',      get label() { return L("Glitter", "لمعان"); },      emoji: '✨',  dark: true,  anim: 'glitter',      css: 'linear-gradient(180deg,#100820 0%,#1a0f30 55%,#0a0616 100%)' },
  { id: 'pastel_dream', get label() { return L("Pastel Dream", "حلم هادئ"); }, emoji: '🌈',  dark: false, anim: 'pastel_dream', css: 'linear-gradient(180deg,#fff0fd 0%,#f0eeff 50%,#f0fff8 100%)' },
  // ── Kawaii illustrated notebook backgrounds ──────────────────────────────
  { id: 'kawaii_garden', get label() { return L("Sunny Garden", "حديقة مشمسة"); }, emoji: '🌻', dark: false, anim: 'kawaii_garden', sound: 'birds',    css: 'linear-gradient(180deg,#fdf6ed 0%,#f9eede 100%)' },
  // ── Pixar-Style Animated Scenes ──────────────────────────────────────────
  { id: 'campfire_anim',   get label() { return L("Campfire Night", "ليلة نار المخيم"); },  emoji: '🔥', dark: true,  anim: 'campfire_anim',   sound: 'fire',  css: 'linear-gradient(180deg,#0d0603 0%,#1a0b04 50%,#090300 100%)' },
  { id: 'moonblink',       get label() { return L("Blinking Moon", "القمر المتلألئ"); },   emoji: '🌕', dark: true,  anim: 'moonblink',       sound: 'wind',  css: 'linear-gradient(180deg,#050a1c 0%,#060e24 50%,#020508 100%)' },
  { id: 'mushroom_forest', get label() { return L("Magic Forest", "الغابة الساحرة"); },    emoji: '🍄', dark: true,  anim: 'mushroom_forest', sound: 'birds', css: 'linear-gradient(180deg,#030f08 0%,#041408 50%,#020905 100%)' },
  { id: 'shooting_stars',  get label() { return L("Meteor Shower", "زخات الشهب"); },   emoji: '⭐', dark: true,  anim: 'shooting_stars',                  css: 'linear-gradient(180deg,#010109 0%,#020210 50%,#000004 100%)' },
  { id: 'autumn_forest',   get label() { return L("Autumn Forest", "غابة الخريف"); },   emoji: '🍂', dark: true,  anim: 'autumn_forest',   sound: 'wind',  css: 'linear-gradient(180deg,#0f0702 0%,#1a0e04 50%,#090401 100%)' },
  { id: 'hot_balloon',     get label() { return L("Sunrise Drift", "شروق الشمس"); },   emoji: '🎈', dark: false, anim: 'hot_balloon',     sound: 'birds', css: 'linear-gradient(180deg,#fff5e0 0%,#ffe8b0 50%,#ffd490 100%)' },
  { id: 'snow_globe',      get label() { return L("Snow Globe", "كرة الثلج"); },      emoji: '❄️', dark: false, anim: 'snow_globe',                      css: 'linear-gradient(180deg,#e6eef8 0%,#d3e2f2 50%,#c4d8ec 100%)' },
  { id: 'lantern_sky',     get label() { return L("Lantern Festival", "مهرجان الفوانيس"); },emoji: '🏮', dark: true,  anim: 'lantern_sky',                     css: 'linear-gradient(180deg,#070411 0%,#0c071c 50%,#040209 100%)' },
  // ── Cozy scenes ──────────────────────────────────────────────────────────
  { id: 'cozy_cafe',    get label() { return L("Cozy Caf\u00e9", "مقهى دافئ"); },    emoji: '☕', dark: true,  anim: 'cozy_cafe',    sound: 'fire',  css: 'linear-gradient(180deg,#2a1c10 0%,#3a2614 55%,#160d06 100%)' },
  { id: 'rain_window',  get label() { return L("Rainy Window", "نافذة ممطرة"); }, emoji: '🪟', dark: true,  anim: 'rain_window',  sound: 'rain',  css: 'linear-gradient(180deg,#101922 0%,#0d151f 55%,#080d14 100%)' },
  { id: 'dandelion',    get label() { return L("Dandelion", "زهرة الهندباء"); },    emoji: '🌼', dark: false, anim: 'dandelion',    sound: 'birds', css: 'linear-gradient(180deg,#eaf6e8 0%,#dcefdc 55%,#cde6d2 100%)' },
  { id: 'boba',         get label() { return L("Boba Bubbles", "فقاعات"); }, emoji: '🧋', dark: false, anim: 'boba',                         css: 'linear-gradient(180deg,#fbeee2 0%,#f5e0cf 55%,#eed2bd 100%)' },
  { id: 'cozy_cabin',   get label() { return L("Cozy Cabin", "كوخ دافئ"); },   emoji: '🏡', dark: true,  anim: 'cozy_cabin',   sound: 'wind',  css: 'linear-gradient(180deg,#0b1220 0%,#0e1626 55%,#070b14 100%)' },
  { id: 'fairy_lights', get label() { return L("Fairy Lights", "أضواء متلألئة"); }, emoji: '🎐', dark: true,  anim: 'fairy_lights',                 css: 'linear-gradient(180deg,#120b1c 0%,#180f28 55%,#0a0614 100%)' },
  // ── Static backgrounds ───────────────────────────────────────────────────
  { id: 'midnight',   get label() { return L("Midnight", "منتصف الليل"); },   emoji: '🌑',  dark: true,  css: 'linear-gradient(180deg,#0c0c14 0%,#050505 100%)' },
  { id: 'charcoal',   get label() { return L("Charcoal", "فحمي"); },   emoji: '🖤',  dark: true,  css: 'linear-gradient(180deg,#17171c 0%,#0d0d11 100%)' },
  { id: 'sunset',     get label() { return L("Sunset", "الغروب"); },     emoji: '🌇',  dark: true,  sound: 'birds',    css: 'linear-gradient(180deg,#2a1620 0%,#3a1f23 55%,#170d12 100%)' },
  { id: 'ember',      get label() { return L("Ember", "جمرة"); },      emoji: '🔥',  dark: true,  sound: 'fire',     css: 'linear-gradient(180deg,#2b1410 0%,#3d1c12 50%,#180b08 100%)' },
  { id: 'goldenhr',   get label() { return L("Golden Hr", "الساعة الذهبية"); },  emoji: '🌅',  dark: true,  sound: 'birds',    css: 'linear-gradient(180deg,#2c2012 0%,#3a2a14 55%,#1a130a 100%)' },
  { id: 'dusk',       get label() { return L("Dusk", "الغسق"); },       emoji: '🌆',  dark: true,  css: 'linear-gradient(180deg,#1d1530 0%,#2c1b3a 50%,#15101f 100%)' },
  { id: 'twilight',   get label() { return L("Twilight", "الشفق"); },   emoji: '🌌',  dark: true,  css: 'linear-gradient(180deg,#101a2e 0%,#221a36 60%,#0d0f1c 100%)' },
  { id: 'berry',      get label() { return L("Berry", "توتي"); },      emoji: '🍷',  dark: true,  css: 'linear-gradient(180deg,#26101e 0%,#371428 55%,#180a13 100%)' },
  { id: 'campfire',   get label() { return L("Campfire", "نار المخيم"); },   emoji: '🏕️', dark: true,  sound: 'fire',     css: 'linear-gradient(180deg,#241710 0%,#3a2415 45%,#15100b 100%)' },
  { id: 'forest',     get label() { return L("Forest", "غابة"); },     emoji: '🌲',  dark: true,  sound: 'birds',    css: 'linear-gradient(180deg,#0f1f17 0%,#0a1510 100%)' },
  { id: 'ocean',      get label() { return L("Ocean", "المحيط"); },      emoji: '🌊',  dark: true,  sound: 'ocean',    css: 'linear-gradient(180deg,#0c1726 0%,#0a1320 100%)' },
  { id: 'lavender',   get label() { return L("Lavender", "الخزامى"); },   emoji: '🪻',  dark: true,  css: 'linear-gradient(180deg,#1b1626 0%,#12101c 100%)' },
  { id: 'peach',      get label() { return L("Peach", "خوخي"); },      emoji: '🍑',  dark: false, sound: 'birds',    css: 'linear-gradient(180deg,#fde8d8 0%,#f9d4be 100%)' },
  { id: 'honey',      get label() { return L("Honey", "عسلي"); },      emoji: '🍯',  dark: false, sound: 'birds',    css: 'linear-gradient(180deg,#f8ead0 0%,#f0d9a8 100%)' },
  { id: 'warmpaper',  get label() { return L("Warm Paper", "ورق دافئ"); }, emoji: '📜',  dark: false, css: 'linear-gradient(180deg,#f6edda 0%,#efe2c6 100%)' },
  { id: 'sepia',      get label() { return L("Sepia", "بني عتيق"); },      emoji: '🕯️', dark: false, sound: 'fire',     css: 'linear-gradient(180deg,#ecdcc2 0%,#ddc7a3 100%)' },
  { id: 'rose',       get label() { return L("Rose", "وردي"); },       emoji: '🌸',  dark: false, sound: 'birds',    css: 'linear-gradient(180deg,#fbeef1 0%,#f5dee3 100%)' },
  { id: 'mint',       get label() { return L("Mint", "نعناعي"); },       emoji: '🍃',  dark: false, sound: 'birds',    css: 'linear-gradient(180deg,#e6f4ec 0%,#d3ebdd 100%)' },
];

// Theme-aware ink colours derived from the chosen background.
function bgInk(dark: boolean) {
  return {
    ink:        dark ? 'rgba(255,255,255,0.90)' : 'rgba(40,32,24,0.92)',
    inkSub:     dark ? 'rgba(255,255,255,0.38)' : 'rgba(70,58,46,0.55)',
    chipBg:     dark ? 'rgba(255,255,255,0.06)' : 'rgba(60,45,30,0.06)',
    chipBorder: dark ? 'rgba(255,255,255,0.10)' : 'rgba(60,45,30,0.14)',
    phClass:    dark ? 'placeholder-white/20' : 'placeholder-black/30',
    borderCol:  dark ? 'rgba(255,255,255,0.08)' : 'rgba(60,45,30,0.12)',
  };
}

// ── Moods ─────────────────────────────────────────────────────────────────
const MOODS_BASE = [
  { id: 'amazing',  emoji: '🔥',  labelEn: 'On Fire', labelAr: 'مشتعل', color: '#1D9E75', bg: 'rgba(29,158,117,0.12)'  },
  { id: 'good',     emoji: '✨',  labelEn: 'Good',    labelAr: 'جيد',   color: '#3B82F6', bg: 'rgba(59,130,246,0.12)'  },
  { id: 'okay',     emoji: '🌊',  labelEn: 'Steady',  labelAr: 'مستقر', color: '#FAC775', bg: 'rgba(250,199,117,0.12)' },
  { id: 'bad',      emoji: '🌧️', labelEn: 'Rough',   labelAr: 'صعب',   color: '#E24B4A', bg: 'rgba(226,75,74,0.12)'  },
  { id: 'terrible', emoji: '🌑',  labelEn: 'Dark',    labelAr: 'مظلم',  color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
];
const MOODS = MOODS_BASE.map(m => ({ ...m, get label() { return L(m.labelEn, m.labelAr); } }));

// ── Entry types ──────────────────────────────────────────────────────────
const ENTRY_TYPES_BASE = [
  { id: 'reflection', emoji: '🪞', labelEn: 'Reflection',  labelAr: 'تأمل',    color: '#8B5CF6' },
  { id: 'gratitude',  emoji: '🙏', labelEn: 'Gratitude',   labelAr: 'امتنان',  color: '#1D9E75' },
  { id: 'win',        emoji: '🏆', labelEn: 'Win Log',     labelAr: 'سجل فوز', color: '#FAC775' },
  { id: 'lesson',     emoji: '📚', labelEn: 'Lesson',      labelAr: 'درس',     color: '#3B82F6' },
  { id: 'raw',        emoji: '⚡', labelEn: 'Raw Thought', labelAr: 'فكرة خام',color: '#E24B4A' },
];
const ENTRY_TYPES = ENTRY_TYPES_BASE.map(e => ({ ...e, get label() { return L(e.labelEn, e.labelAr); } }));

// ── FAB entry-type menu ───────────────────────────────────────────────────
const FAB_ENTRIES = [
  { type: 'reflection', emoji: '📔', get label() { return L('My Diary', 'يومياتي'); },     get desc() { return L('Reflect on your day & thoughts', 'تأمّل يومك وأفكارك'); }, color: '#8B5CF6', withPrompt: false },
  { type: 'raw',        emoji: '📝', get label() { return L('Quick Note', 'ملاحظة سريعة'); }, get desc() { return L('Capture a thought instantly', 'دوّن فكرة فورًا'); },      color: '#3B82F6', withPrompt: false },
];

// ── Animated journal entry templates ─────────────────────────────────────
const TODAY_STR = () => fmtDate(uiLang(), new Date(), { month: 'long', day: 'numeric', year: 'numeric' });
const JOURNAL_TEMPLATES = [
  {
    id: 'morning', get label() { return L('Morning Mindset', 'نية الصباح'); }, get sub() { return L('Start the day with intention', 'ابدأ يومك بنية'); }, emoji: '🌅',
    color: '#FAC775', anim: 'campfire_anim', bgId: 'campfire_anim',
    body: () => L(`🌅 Morning Mindset — ${TODAY_STR()}\n\n**Grateful for:**\n• \n\n**Today's focus:**\n\n\n**One hard thing I'll do:**\n\n\n**Intention for today:**\n`,
                  `🌅 نية الصباح — ${TODAY_STR()}\n\n**أحمد الله على:**\n• \n\n**تركيزي اليوم:**\n\n\n**أمر صعب سأفعله:**\n\n\n**نيتي لهذا اليوم:**\n`),
  },
  {
    id: 'night', get label() { return L('Night Reflection', 'محاسبة الليل'); }, get sub() { return L('Close the day with clarity', 'اختم يومك بوضوح'); }, emoji: '🌙',
    color: '#8B5CF6', anim: 'moonblink', bgId: 'moonblink',
    body: () => L(`🌙 Night Reflection — ${TODAY_STR()}\n\n**What went well:**\n• \n\n**What I learned:**\n\n\n**What I'd do differently:**\n\n\n**Tomorrow starts with:**\n`,
                  `🌙 محاسبة الليل — ${TODAY_STR()}\n\n**ما الذي سار جيدًا:**\n• \n\n**ما الذي تعلّمته:**\n\n\n**ما الذي سأفعله بشكل مختلف:**\n\n\n**غدًا أبدأ بـ:**\n`),
  },
  {
    id: 'gratitude', get label() { return L('Gratitude Garden', 'حديقة الشكر'); }, get sub() { return L('Count your blessings', 'عُدّ نعم الله عليك'); }, emoji: '🌸',
    color: '#1D9E75', anim: 'autumn_forest', bgId: 'autumn_forest',
    body: () => L(`🌸 Gratitude Garden — ${TODAY_STR()}\n\n**3 things I'm grateful for:**\n1. \n2. \n3. \n\n**Someone I appreciate:**\n\n\n**A small win today:**\n\n\n**What made me smile:**\n`,
                  `🌸 حديقة الشكر — ${TODAY_STR()}\n\n**٣ نعم أحمد الله عليها:**\n١. \n٢. \n٣. \n\n**شخص أقدّره:**\n\n\n**إنجاز صغير اليوم:**\n\n\n**ما الذي أسعدني:**\n`),
  },
];

// ── Emoji bullet options ──────────────────────────────────────────────────
const BULLET_EMOJIS = ['👉','🌸','💕','✨','🦋','💫','🎀','💎','🌟','🍀','🌺','⭐','🌙','🔥','💜'];

// ── Ambient focus sounds ──────────────────────────────────────────────────
const FOCUS_SOUNDS = [
  { id: 'raining',         get label() { return L("Rain", "مطر"); },            emoji: '🌧️' },
  { id: 'morning_park',    get label() { return L("Forest", "غابة"); },          emoji: '🌳' },
  { id: 'sunrise_hush',    get label() { return L("Sunrise Hush", "هدوء الشروق"); },    emoji: '🌄' },
  { id: 'weight_of_truth', get label() { return L("Weight of Truth", "ثقل الحقيقة"); }, emoji: '⚖️' },
  { id: 'truth_2am',       get label() { return L("2 AM Truth", "صدق آخر الليل"); },      emoji: '🌙' },
  { id: 'the_room',        get label() { return L("The Room You're In", "الغرفة التي أنت فيها"); }, emoji: '🚪' },
  { id: 'quiet_power',     get label() { return L("5 AM Quiet Power", "هدوء الفجر"); },   emoji: '💪' },
];

// ── Daily prompts ────────────────────────────────────────────────────────
const PROMPTS = [
  { type: 'reflection', get text() { return L("Where did your winner self show up today? Where did the loser self sneak in?", "أين ظهرت نفسك الفائزة اليوم؟ وأين تسلّلت نفسك الكسولة؟"); } },
  { type: 'gratitude',  get text() { return L("Name 3 things you have right now that past you would have prayed for.", "اذكر ٣ نعم عندك الآن كنت في الماضي تدعو الله أن يرزقك إياها."); } },
  { type: 'win',        get text() { return L("What's one thing you did today that your lazy self didn't want to do?", "ما الشيء الذي فعلته اليوم ولم تكن نفسك الكسولة تريده؟"); } },
  { type: 'lesson',     get text() { return L("What's the most expensive lesson you learned this week \u2014 and what will you do with it?", "ما أغلى درس تعلّمته هذا الأسبوع — وماذا ستفعل به؟"); } },
  { type: 'raw',        get text() { return L("What's the conversation you keep avoiding having with yourself?", "ما الحديث الذي تتجنّب أن تخوضه مع نفسك؟"); } },
  { type: 'reflection', get text() { return L("If the person you want to become was watching you today, what would they think?", "لو كان الشخص الذي تريد أن تصبحه يراقبك اليوم، فماذا سيقول؟"); } },
  { type: 'gratitude',  get text() { return L("Who believed in you before you believed in yourself? Have you told them lately?", "من آمن بك قبل أن تؤمن بنفسك؟ هل أخبرته بذلك مؤخرًا؟"); } },
  { type: 'win',        get text() { return L("What tiny win happened today that deserves more credit than you gave it?", "ما الإنجاز الصغير اليوم الذي يستحق تقديرًا أكبر مما أعطيته؟"); } },
  { type: 'lesson',     get text() { return L("What pattern keeps repeating in your life? What is it trying to teach you?", "ما النمط الذي يتكرر في حياتك؟ وماذا يحاول أن يعلّمك؟"); } },
  { type: 'raw',        get text() { return L("What are you pretending not to know?", "ما الذي تتظاهر بأنك لا تعرفه؟"); } },
  { type: 'reflection', get text() { return L("Describe your ideal day one year from now \u2014 with uncomfortable specificity.", "صف يومك المثالي بعد سنة من الآن — بتفاصيل دقيقة."); } },
  { type: 'raw',        get text() { return L("What would you write if you were guaranteed no one would ever read it?", "ماذا كنت ستكتب لو ضُمن لك أن لا أحد سيقرؤه أبدًا؟"); } },
  { type: 'gratitude',  get text() { return L("What's a struggle you're grateful for, because of who it made you?", "ما الابتلاء الذي تحمد الله عليه لما صنعه فيك؟"); } },
  { type: 'lesson',     get text() { return L("What decision did you make this week that your future self will thank you for?", "ما القرار الذي اتخذته هذا الأسبوع وسيشكرك عليه مستقبلك؟"); } },
  { type: 'win',        get text() { return L("What fear did you face today, no matter how small?", "ما الخوف الذي واجهته اليوم ولو كان صغيرًا؟"); } },
];

// ── Utilities ────────────────────────────────────────────────────────────
function wc(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
function fmt(iso: string) {
  return fmtDate(uiLang(), iso, { month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtSm(iso: string) {
  return fmtDate(uiLang(), iso, { weekday: 'short', month: 'short', day: 'numeric' });
}
function calcStreak(entries: JournalEntry[]) {
  const dates = [...new Set(entries.map(e => e.createdAt.slice(0, 10)))].sort().reverse();
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const ymd = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    if (dates.includes(ymd)) streak++;
    else if (i > 0) break;
  }
  return streak;
}
function fmtElapsed(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ── Animated journal background overlay ─────────────────────────────────
const JournalBgAnim: React.FC<{ type: string }> = ({ type }) => {
  const noise = (s: number, max: number) => (Math.sin(s * 99.73) * 0.5 + 0.5) * max;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      <style>{`
        @keyframes jbFall        { 0%{transform:translateY(-12vh)} 100%{transform:translateY(112vh)} }
        @keyframes jbSnow        { 0%{transform:translateY(-12vh) translateX(0)} 100%{transform:translateY(112vh) translateX(26px)} }
        @keyframes jbRise        { 0%{transform:translateY(0) scale(1);opacity:0} 12%{opacity:.9} 100%{transform:translateY(-95vh) translateX(16px) scale(.35);opacity:0} }
        @keyframes jbTwinkle     { 0%,100%{opacity:.12} 50%{opacity:1} }
        @keyframes jbMoonGlow    { 0%,100%{opacity:.8} 50%{opacity:1} }
        @keyframes jbAurora      { 0%{transform:scaleX(1) translateY(0);opacity:.18} 50%{transform:scaleX(1.15) translateY(-12px);opacity:.38} 100%{transform:scaleX(1) translateY(0);opacity:.18} }
        @keyframes jbFirefly     { 0%{transform:translate(0,0);opacity:0} 20%{opacity:.9} 80%{opacity:.7} 100%{transform:translate(var(--dx),var(--dy));opacity:0} }
        @keyframes jbSakura      { 0%{transform:translateY(-8vh) rotate(0deg)} 100%{transform:translateY(108vh) rotate(360deg)} }
        @keyframes jbLightning   { 0%,92%,100%{opacity:0} 93%,99%{opacity:.55} 96%{opacity:.1} }
        @keyframes jbMist        { 0%{transform:translateX(-8%) scaleY(1);opacity:.08} 50%{transform:translateX(8%) scaleY(1.1);opacity:.18} 100%{transform:translateX(-8%) scaleY(1);opacity:.08} }
        @keyframes jbSakuraSway  { 0%,100%{transform:translateX(0)} 50%{transform:translateX(18px)} }
        @keyframes jbButterfly   { 0%{transform:translate(0,0) rotate(-8deg);opacity:.45} 25%{transform:translate(18px,-28px) rotate(8deg) scaleX(-1);opacity:.8} 50%{transform:translate(35px,-8px) rotate(-8deg);opacity:.6} 75%{transform:translate(18px,-32px) rotate(8deg) scaleX(-1);opacity:.85} 100%{transform:translate(0,0) rotate(-8deg);opacity:.45} }
        @keyframes jbHeartsRise  { 0%{transform:translateY(0) scale(.4);opacity:0} 10%{opacity:.85} 85%{opacity:.5} 100%{transform:translateY(-110vh) scale(1.1);opacity:0} }
        @keyframes jbRoseFall    { 0%{transform:translateY(-10vh) rotate(0deg)} 100%{transform:translateY(112vh) rotate(380deg)} }
        @keyframes jbGlitter     { 0%,100%{opacity:.08;transform:scale(.7)} 50%{opacity:1;transform:scale(1.4)} }
        @keyframes jbPastelBlob  { 0%{transform:scaleX(1) translateY(0);opacity:.18} 50%{transform:scaleX(1.2) translateY(-15px);opacity:.38} 100%{transform:scaleX(1) translateY(0);opacity:.18} }
        /* ── kawaii scenes ── */
        @keyframes jbSunBob      { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
        @keyframes jbSunRays     { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        @keyframes jbCloudFloat  { 0%{transform:translateX(0)} 50%{transform:translateX(18px)} 100%{transform:translateX(0)} }
        @keyframes jbBeeOrbit    { 0%{transform:translate(0,0)} 25%{transform:translate(52px,-38px)} 50%{transform:translate(90px,4px)} 75%{transform:translate(40px,38px)} 100%{transform:translate(0,0)} }
        @keyframes jbBeeWings    { 0%,100%{opacity:.9} 50%{opacity:.3} }
        @keyframes jbFloralSway  { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(4deg)} }
        @keyframes jbKbutterfly  { 0%,100%{transform:translate(0,0) scaleX(1)} 35%{transform:translate(34px,-28px) scaleX(-1)} 70%{transform:translate(12px,-52px) scaleX(1)} }
        @keyframes jbOwlSway     { 0%,100%{transform:rotate(-6deg)} 50%{transform:rotate(6deg)} }
        @keyframes jbOwlBlink    { 0%,80%,100%{transform:scaleY(1)} 88%,94%{transform:scaleY(0.08)} }
        @keyframes jbMoonGlow2   { 0%,100%{filter:drop-shadow(0 0 8px rgba(255,240,160,0.5))} 50%{filter:drop-shadow(0 0 22px rgba(255,240,160,0.95))} }
        @keyframes jbShootStar   { 0%,70%,100%{transform:translate(0,0);opacity:0} 72%{opacity:1} 88%{transform:translate(-120px,120px);opacity:0} }
        @keyframes jbFishSwim    { 0%,100%{transform:translateX(0) scaleX(1)} 45%{transform:translateX(80px) scaleX(1)} 55%{transform:translateX(80px) scaleX(-1)} }
        @keyframes jbBubbleUp    { 0%{transform:translateY(0);opacity:.8} 100%{transform:translateY(-80px);opacity:0} }
        @keyframes jbWaveSlide   { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        @keyframes jbMushroomBob { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.07)} }
        /* ── Pixar-style scenes ── */
        @keyframes jbCampFlicker  { 0%,100%{transform:scaleY(1) skewX(0deg);opacity:.85} 30%{transform:scaleY(1.1) skewX(-4deg);opacity:1} 70%{transform:scaleY(.9) skewX(3deg);opacity:.78} }
        @keyframes jbMoonPulse    { 0%,100%{transform:scale(1);filter:drop-shadow(0 0 18px rgba(220,210,130,.4))} 50%{transform:scale(1.035);filter:drop-shadow(0 0 38px rgba(245,235,160,.9))} }
        @keyframes jbStarBlink    { 0%,100%{opacity:.1} 50%{opacity:.95} }
        @keyframes jbCloudDrift   { 0%{transform:translateX(0)} 50%{transform:translateX(22px)} 100%{transform:translateX(0)} }
        @keyframes jbOwlBlink2    { 0%,82%,100%{transform:scaleY(1)} 85%,95%{transform:scaleY(0.06)} }
        @keyframes jbMushroomGlw  { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes jbSporeUp      { 0%{transform:translateY(0) scale(1);opacity:.7} 100%{transform:translateY(-65vh) translateX(8px) scale(.25);opacity:0} }
        @keyframes jbFishDrift    { 0%,100%{transform:translateX(0) scaleX(1)} 48%{transform:translateX(80px) scaleX(1)} 52%{transform:translateX(80px) scaleX(-1)} }
        @keyframes jbBubbleDrift  { 0%{transform:translateY(0) translateX(0);opacity:.7} 50%{transform:translateY(-30px) translateX(5px)} 100%{transform:translateY(-60px) translateX(-3px);opacity:0} }
        @keyframes jbShootMeteor  { 0%,74%,100%{transform:translate(0,0);opacity:0} 76%{opacity:1} 90%{transform:translate(-120px,120px);opacity:0} }
        @keyframes jbAutumnLeaf   { 0%{transform:translateY(-8vh) rotate(0deg)} 100%{transform:translateY(110vh) rotate(400deg)} }
        @keyframes jbBalloonFloat { 0%,100%{transform:translateY(0) translateX(0)} 35%{transform:translateY(-22px) translateX(10px)} 65%{transform:translateY(-38px) translateX(-6px)} }
        @keyframes jbBirdFly      { 0%{transform:translateX(-15vw)} 100%{transform:translateX(120vw)} }
        @keyframes jbSnowSlow     { 0%{transform:translateY(-10vh)} 100%{transform:translateY(112vh)} }
        @keyframes jbGlobeGlow    { 0%,100%{opacity:.25} 50%{opacity:.48} }
        @keyframes jbLanternRise  { 0%{transform:translateY(0) translateX(0);opacity:.85} 60%{transform:translateY(-55vh) translateX(12px)} 100%{transform:translateY(-100vh) translateX(-6px);opacity:0} }
        @keyframes jbLanternSway  { 0%,100%{transform:rotate(-5deg)} 50%{transform:rotate(5deg)} }
        /* ── cozy scenes ── */
        @keyframes jbSteamRise    { 0%{transform:translateY(0) scaleX(1);opacity:0} 15%{opacity:.5} 60%{opacity:.28} 100%{transform:translateY(-70px) scaleX(1.7);opacity:0} }
        @keyframes jbDropSlide    { 0%{transform:translateY(-8px);opacity:0} 12%{opacity:.7} 88%{opacity:.6} 100%{transform:translateY(88vh);opacity:0} }
        @keyframes jbSeedDrift    { 0%{transform:translate(0,0) rotate(0deg);opacity:0} 12%{opacity:.9} 88%{opacity:.7} 100%{transform:translate(var(--dx),-92vh) rotate(180deg);opacity:0} }
        @keyframes jbJellyRise    { 0%{transform:translateY(0) scale(1);opacity:0} 14%{opacity:.85} 85%{opacity:.6} 100%{transform:translateY(-96vh) scale(.7);opacity:0} }
        @keyframes jbJellyPulse   { 0%,100%{transform:scaleY(1) scaleX(1)} 50%{transform:scaleY(.82) scaleX(1.12)} }
        @keyframes jbBobaUp       { 0%{transform:translateY(0);opacity:0} 15%{opacity:.85} 100%{transform:translateY(-90vh);opacity:0} }
        @keyframes jbWindowGlow   { 0%,100%{opacity:.75} 50%{opacity:1} }
        @keyframes jbLightTwinkle { 0%,100%{opacity:.25;transform:scale(.85)} 50%{opacity:1;transform:scale(1.15)} }
        @keyframes jbKoiSwim      { 0%{transform:translateX(-12vw) rotate(6deg)} 50%{transform:translateX(50vw) rotate(-6deg)} 100%{transform:translateX(112vw) rotate(6deg)} }
        @keyframes jbRipple       { 0%{transform:scale(.3);opacity:.55} 100%{transform:scale(1.6);opacity:0} }
        @keyframes jbBunnyBob     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes jbZzz          { 0%{transform:translate(0,0) scale(.7);opacity:0} 20%{opacity:.9} 100%{transform:translate(22px,-46px) scale(1.1);opacity:0} }
        @keyframes jbCatTail      { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(10deg)} }
        /* ── Islamic scenes ── */
        @keyframes jbCrescentGlow { 0%,100%{filter:drop-shadow(0 0 12px rgba(245,235,170,0.5))} 50%{filter:drop-shadow(0 0 30px rgba(250,240,185,0.95))} }
        @keyframes jbLampSway     { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(4deg)} }
        @keyframes jbLampGlow     { 0%,100%{opacity:.7} 50%{opacity:1} }
        @keyframes jbTawafRing    { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbGeoSpin      { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbGeoSpinRev   { 0%{transform:translate(-50%,-50%) rotate(360deg)} 100%{transform:translate(-50%,-50%) rotate(0deg)} }
        @keyframes jbCalligGlow   { 0%,100%{opacity:.55;filter:drop-shadow(0 0 10px rgba(250,230,160,0.4))} 50%{opacity:1;filter:drop-shadow(0 0 26px rgba(250,230,160,0.9))} }
        @keyframes jbRayPulse     { 0%,100%{opacity:.18;transform:translateX(-50%) scaleY(1)} 50%{opacity:.42;transform:translateX(-50%) scaleY(1.12)} }
        @keyframes jbRaySpin      { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbPalmSway     { 0%,100%{transform:rotate(-3deg)} 50%{transform:rotate(3deg)} }
        @keyframes jbGoldFloat    { 0%{transform:translateY(0) scale(1);opacity:0} 15%{opacity:.9} 100%{transform:translateY(-70vh) translateX(10px) scale(.4);opacity:0} }
        @keyframes jbDomeGlow     { 0%,100%{filter:drop-shadow(0 0 14px rgba(70,220,150,0.35))} 50%{filter:drop-shadow(0 0 30px rgba(90,240,170,0.7))} }
        @keyframes jbSunRise      { 0%,100%{transform:translateX(-50%) translateY(6px);opacity:.85} 50%{transform:translateX(-50%) translateY(0);opacity:1} }
      `}</style>

      {type === 'rain' && Array.from({ length: 30 }).map((_, i) => (
        <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, width: '1.4px', height: `${10+noise(i+7,8)}vh`, background: 'linear-gradient(transparent,rgba(170,200,255,0.5))', willChange: 'transform', animation: `jbFall ${0.55+noise(i+7,0.7)}s linear ${-noise(i+3,3)}s infinite` }}/>
      ))}

      {type === 'snow' && Array.from({ length: 25 }).map((_, i) => {
        const s = 2 + noise(i, 4);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, width: s, height: s, borderRadius: '50%', background: 'rgba(255,255,255,0.85)', willChange: 'transform', animation: `jbSnow ${4+noise(i+5,5)}s linear ${-noise(i+2,6)}s infinite` }}/>;
      })}

      {(type === 'stars' || type === 'moon') && Array.from({ length: 30 }).map((_, i) => {
        const s = 1 + noise(i, 2.2);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,100)}%`, width: s, height: s, borderRadius: '50%', background: '#fff', animation: `jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
      })}
      {type === 'moon' && <div style={{ position: 'absolute', top: '7%', right: '11%', width: 78, height: 78, borderRadius: '50%', background: 'radial-gradient(circle at 38% 38%, #fdf6d8, #e9dca0 60%, #d8c984)', boxShadow: '0 0 48px 14px rgba(245,235,180,0.32)', animation: 'jbMoonGlow 5s ease-in-out infinite' }}/>}

      {type === 'embers' && Array.from({ length: 20 }).map((_, i) => {
        const s = 2 + noise(i, 3);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, bottom: 0, width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle, #ffce8a, #ff7a33)', boxShadow: '0 0 6px rgba(255,140,60,0.7)', willChange: 'transform', animation: `jbRise ${3+noise(i+6,4)}s ease-out ${-noise(i,5)}s infinite` }}/>;
      })}

      {type === 'aurora' && [
        { col: 'rgba(32,200,160,0.22)', w: '70%', left: '5%',  top: '8%',  h: 90,  dur: 7 },
        { col: 'rgba(80,120,255,0.18)', w: '55%', left: '30%', top: '14%', h: 70,  dur: 9 },
        { col: 'rgba(160,80,255,0.15)', w: '50%', left: '45%', top: '6%',  h: 80,  dur: 11 },
        { col: 'rgba(20,220,140,0.12)', w: '40%', left: '15%', top: '22%', h: 55,  dur: 8 },
      ].map((a, i) => (
        <div key={i} style={{ position: 'absolute', left: a.left, top: a.top, width: a.w, height: a.h, borderRadius: '50%', background: a.col, filter: 'blur(28px)', animation: `jbAurora ${a.dur}s ease-in-out ${-i*1.8}s infinite` }}/>
      ))}
      {type === 'aurora' && Array.from({ length: 20 }).map((_, i) => {
        const s = 1 + noise(i, 1.5);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,60)}%`, width: s, height: s, borderRadius: '50%', background: '#fff', animation: `jbTwinkle ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
      })}

      {type === 'fireflies' && Array.from({ length: 20 }).map((_, i) => {
        const dx = (noise(i+1,80)-40).toFixed(1);
        const dy = (noise(i+2,80)-40).toFixed(1);
        const s  = 3 + noise(i, 4);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, top: `${noise(i+8,80)+10}%`, width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle,#d4ff80,#88ff44)', boxShadow: `0 0 ${6+noise(i,8)}px rgba(160,255,80,0.8)`, ['--dx' as any]: `${dx}px`, ['--dy' as any]: `${dy}px`, willChange: 'transform', animation: `jbFirefly ${3+noise(i+3,4)}s ease-in-out ${-noise(i+1,5)}s infinite` }}/>;
      })}

      {type === 'sakura' && Array.from({ length: 20 }).map((_, i) => {
        const s = 6 + noise(i, 8);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, fontSize: s, lineHeight: 1, willChange: 'transform', animation: `jbSakura ${5+noise(i+4,6)}s linear ${-noise(i+2,8)}s infinite, jbSakuraSway ${2+noise(i,2)}s ease-in-out ${-noise(i,2)}s infinite` }}>🌸</span>;
      })}

      {type === 'lightning' && Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: `${15+noise(i,70)}%`, top: '5%', width: 2, height: `${30+noise(i+3,40)}vh`, background: 'linear-gradient(180deg,rgba(200,220,255,0.9),rgba(150,180,255,0.2))', filter: 'blur(1px)', boxShadow: '0 0 12px rgba(180,210,255,0.8)', animation: `jbLightning ${4+noise(i,6)}s linear ${-noise(i+2,8)}s infinite` }}/>
      ))}
      {type === 'lightning' && Array.from({ length: 20 }).map((_, i) => {
        const s = 1 + noise(i, 1.5);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,100)}%`, width: s, height: s, borderRadius: '50%', background: 'rgba(200,220,255,0.6)', animation: `jbTwinkle ${1+noise(i+4,2)}s ease-in-out ${-noise(i,3)}s infinite` }}/>;
      })}

      {type === 'mist' && Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: '-10%', top: `${10+i*15}%`, width: '120%', height: `${40+noise(i,30)}px`, background: 'rgba(180,200,230,0.07)', filter: 'blur(18px)', borderRadius: '50%', animation: `jbMist ${6+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>
      ))}

      {/* ── Butterflies ── */}
      {type === 'butterflies' && Array.from({ length: 12 }).map((_, i) => {
        const sz = 18 + noise(i, 18);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,85)+5}%`, top: `${noise(i+3,75)+8}%`, fontSize: sz, lineHeight: 1, animation: `jbButterfly ${4+noise(i+1,4)}s ease-in-out ${-noise(i,5)}s infinite` }}>🦋</span>;
      })}

      {/* ── Floating Hearts ── */}
      {type === 'hearts' && Array.from({ length: 18 }).map((_, i) => {
        const sz = 14 + noise(i, 20);
        const hearts = ['💕','💖','💗','💓','🩷','💝'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, bottom: `-${noise(i,10)+5}%`, fontSize: sz, lineHeight: 1, willChange: 'transform', animation: `jbHeartsRise ${5+noise(i+2,5)}s ease-in ${-noise(i,8)}s infinite` }}>{hearts[i % hearts.length]}</span>;
      })}

      {/* ── Rose Petals ── */}
      {type === 'rose_petals' && Array.from({ length: 22 }).map((_, i) => {
        const sz = 10 + noise(i, 14);
        const petals = ['🌹','🌸','🥀','🪷'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,95)+2}%`, top: 0, fontSize: sz, lineHeight: 1, willChange: 'transform', animation: `jbRoseFall ${5+noise(i+3,6)}s linear ${-noise(i,8)}s infinite` }}>{petals[i % petals.length]}</span>;
      })}

      {/* ── Glitter Stars ── */}
      {type === 'glitter' && Array.from({ length: 50 }).map((_, i) => {
        const s = 2 + noise(i, 5);
        const glitterCols = ['#ff88cc','#cc88ff','#88ccff','#ffcc88','#ffffff','#ffaaee'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+7,100)}%`, width: s, height: s, borderRadius: '50%', background: glitterCols[i % glitterCols.length], boxShadow: `0 0 ${4+noise(i,6)}px ${glitterCols[i % glitterCols.length]}`, animation: `jbGlitter ${0.8+noise(i+2,2.2)}s ease-in-out ${-noise(i+1,3)}s infinite` }}/>;
      })}

      {/* ── Pastel Dream blobs ── */}
      {type === 'pastel_dream' && [
        { col: 'rgba(255,182,213,0.25)', w: 180, left: '5%',  top: '10%', dur: 7 },
        { col: 'rgba(182,182,255,0.22)', w: 160, left: '55%', top: '5%',  dur: 9 },
        { col: 'rgba(182,255,213,0.20)', w: 200, left: '20%', top: '55%', dur: 11 },
        { col: 'rgba(255,220,182,0.20)', w: 150, left: '65%', top: '50%', dur: 8 },
        { col: 'rgba(213,182,255,0.18)', w: 140, left: '40%', top: '30%', dur: 10 },
      ].map((b, i) => (
        <div key={i} style={{ position: 'absolute', left: b.left, top: b.top, width: b.w, height: b.w * 0.6, borderRadius: '50%', background: b.col, filter: 'blur(32px)', animation: `jbPastelBlob ${b.dur}s ease-in-out ${-i*1.5}s infinite` }}/>
      ))}
      {type === 'pastel_dream' && Array.from({ length: 15 }).map((_, i) => {
        const sparkles = ['✨','🌟','💫','⭐'];
        const sz = 10 + noise(i, 12);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, top: `${noise(i+4,85)+5}%`, fontSize: sz, animation: `jbTwinkle ${1.5+noise(i+3,3)}s ease-in-out ${-noise(i,3)}s infinite` }}>{sparkles[i % sparkles.length]}</span>;
      })}

      {/* ══════════════ KAWAII GARDEN ══════════════ */}
      {type === 'kawaii_garden' && (<>
        {/* Sun */}
        <div style={{ position:'absolute', top:26, right:26, animation:'jbSunBob 4s ease-in-out infinite' }}>
          <svg width="84" height="84" viewBox="0 0 84 84">
            <g style={{ transformOrigin:'42px 42px', animation:'jbSunRays 10s linear infinite' }}>
              {[0,45,90,135,180,225,270,315].map((d,i)=>(
                <polygon key={i} points="40,6 44,6 42,0" fill="#FFD600"
                  style={{ transformOrigin:'42px 42px', transform:`rotate(${d}deg)` }}/>
              ))}
            </g>
            <circle cx="42" cy="42" r="24" fill="#FFE22A" stroke="#FFD600" strokeWidth="1.5"/>
            <ellipse cx="35" cy="39" rx="3.2" ry="3.8" fill="#7B4F28"/>
            <ellipse cx="49" cy="39" rx="3.2" ry="3.8" fill="#7B4F28"/>
            <path d="M35,50 Q42,59 49,50" stroke="#7B4F28" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
            <ellipse cx="29" cy="46" rx="6" ry="4" fill="#FF7043" opacity="0.42"/>
            <ellipse cx="55" cy="46" rx="6" ry="4" fill="#FF7043" opacity="0.42"/>
          </svg>
        </div>
        {/* Rainbow */}
        <div style={{ position:'absolute', top:'20%', left:0, right:0, display:'flex', justifyContent:'center', opacity:0.5, pointerEvents:'none' }}>
          <svg width="310" height="115" viewBox="0 0 310 115">
            {([['#FF4444',95],['#FF9933',85],['#FFEE00',75],['#44BB55',65],['#3388FF',55]] as [string,number][]).map(([c,r],i)=>(
              <path key={i} d={`M8,112 A${r},${r} 0 0,1 302,112`} fill="none" stroke={c} strokeWidth="7" opacity="0.75"/>
            ))}
          </svg>
        </div>
        {/* Cloud 1 */}
        <div style={{ position:'absolute', top:'13%', left:'5%', animation:'jbCloudFloat 8s ease-in-out infinite' }}>
          <svg width="104" height="54" viewBox="0 0 104 54">
            <ellipse cx="52" cy="38" rx="40" ry="17" fill="white" opacity="0.92"/>
            <ellipse cx="33" cy="32" rx="23" ry="20" fill="white" opacity="0.92"/>
            <ellipse cx="70" cy="29" rx="21" ry="18" fill="white" opacity="0.92"/>
          </svg>
        </div>
        {/* Cloud 2 */}
        <div style={{ position:'absolute', top:'25%', right:'6%', animation:'jbCloudFloat 12s ease-in-out 3s infinite' }}>
          <svg width="82" height="44" viewBox="0 0 82 44">
            <ellipse cx="41" cy="32" rx="32" ry="14" fill="white" opacity="0.86"/>
            <ellipse cx="25" cy="26" rx="19" ry="15" fill="white" opacity="0.86"/>
            <ellipse cx="58" cy="23" rx="17" ry="13" fill="white" opacity="0.86"/>
          </svg>
        </div>
        {/* Bee */}
        <div style={{ position:'absolute', top:'36%', left:'16%', animation:'jbBeeOrbit 6s ease-in-out infinite' }}>
          <svg width="40" height="32" viewBox="0 0 40 32">
            <ellipse cx="14" cy="10" rx="12" ry="7" fill="rgba(210,238,255,0.88)" style={{ animation:'jbBeeWings 0.18s ease-in-out infinite' }}/>
            <ellipse cx="26" cy="10" rx="12" ry="7" fill="rgba(210,238,255,0.88)" style={{ animation:'jbBeeWings 0.18s ease-in-out 0.09s infinite' }}/>
            <ellipse cx="20" cy="21" rx="12" ry="9" fill="#FFD600"/>
            <rect x="10" y="18" width="20" height="4" rx="1.5" fill="#222"/>
            <rect x="10" y="23" width="20" height="3" rx="1.5" fill="#222"/>
            <circle cx="16" cy="16" r="1.8" fill="#222"/>
            <circle cx="24" cy="16" r="1.8" fill="#222"/>
            <line x1="17" y1="13" x2="13" y2="4" stroke="#222" strokeWidth="1.3" strokeLinecap="round"/>
            <circle cx="12" cy="3.5" r="2.2" fill="#222"/>
            <line x1="23" y1="13" x2="27" y2="4" stroke="#222" strokeWidth="1.3" strokeLinecap="round"/>
            <circle cx="28" cy="3.5" r="2.2" fill="#222"/>
          </svg>
        </div>
        {/* Butterfly */}
        <div style={{ position:'absolute', top:'44%', left:'58%', animation:'jbKbutterfly 7s ease-in-out 1s infinite' }}>
          <svg width="46" height="38" viewBox="0 0 46 38">
            <ellipse cx="18" cy="15" rx="14" ry="11" fill="#FF85C0" opacity="0.85"/>
            <ellipse cx="28" cy="15" rx="14" ry="11" fill="#FF85C0" opacity="0.85"/>
            <ellipse cx="18" cy="28" rx="9" ry="7" fill="#FF4DA0" opacity="0.75"/>
            <ellipse cx="28" cy="28" rx="9" ry="7" fill="#FF4DA0" opacity="0.75"/>
            <ellipse cx="23" cy="21" rx="2.5" ry="10" fill="#8B1A5E"/>
            <line x1="23" y1="13" x2="18" y2="5" stroke="#8B1A5E" strokeWidth="1.3"/>
            <line x1="23" y1="13" x2="28" y2="5" stroke="#8B1A5E" strokeWidth="1.3"/>
            <circle cx="18" cy="4.5" r="2" fill="#8B1A5E"/>
            <circle cx="28" cy="4.5" r="2" fill="#8B1A5E"/>
          </svg>
        </div>
        {/* Grass strip */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:90, pointerEvents:'none' }}>
          <svg width="100%" height="90" viewBox="0 0 390 90" preserveAspectRatio="none">
            <ellipse cx="195" cy="118" rx="270" ry="82" fill="#A8D85A" opacity="0.88"/>
          </svg>
        </div>
        {/* Flowers */}
        {(['8%','20%','32%','46%','60%','72%','86%'] as string[]).map((l,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'6%', left:l, transformOrigin:'50% 100%', animation:`jbFloralSway ${2.4+i*0.3}s ease-in-out ${i*0.55}s infinite` }}>
            <svg width="34" height="52" viewBox="0 0 34 52">
              <line x1="17" y1="28" x2="17" y2="50" stroke="#5A8F20" strokeWidth="2.5"/>
              {[0,60,120,180,240,300].map((deg,j)=>(
                <g key={j} transform={`rotate(${deg} 17 28)`}>
                  <ellipse cx="17" cy="19" rx="5" ry="9" fill={['#FFE033','#FF6B6B','#FF85C0','#6BCB77','#FFB347','#9B59FF'][i%6]} opacity="0.92"/>
                </g>
              ))}
              <circle cx="17" cy="28" r="6.5" fill="#FFD600"/>
            </svg>
          </div>
        ))}
        {/* Floating hearts */}
        {[0,1,2,3].map(i=>(
          <span key={i} style={{ position:'absolute', left:`${16+i*20}%`, bottom:'14%', fontSize:11+i*4, lineHeight:1, animation:`jbHeartsRise ${4+i*1.2}s ease-in ${i*2.2}s infinite` }}>💕</span>
        ))}
      </>)}

      {/* ══════════════ KAWAII NIGHT ══════════════ */}
      {type === 'kawaii_night' && (<>
        {/* Stars */}
        {Array.from({length:38}).map((_,i)=>{
          const s = 1+noise(i,2.5);
          return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,88)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
        })}
        {/* Crescent moon */}
        <div style={{ position:'absolute', top:28, right:28, animation:'jbMoonGlow2 5s ease-in-out infinite' }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r="30" fill="#FFF8DC"/>
            <circle cx="52" cy="26" r="24" fill="#1c1535"/>
            <ellipse cx="27" cy="40" rx="3" ry="3.5" fill="#8B6914"/>
            <ellipse cx="38" cy="42" rx="3" ry="3.5" fill="#8B6914"/>
            <path d="M27,50 Q32.5,57 38,50" stroke="#8B6914" strokeWidth="2" fill="none" strokeLinecap="round"/>
          </svg>
        </div>
        {/* Shooting stars */}
        {[0,1,2].map(i=>(
          <div key={i} style={{ position:'absolute', top:`${6+i*13}%`, right:`${8+i*18}%`, width:90, height:3, background:'linear-gradient(90deg,rgba(255,255,255,0.95),transparent)', borderRadius:2, animation:`jbShootStar ${7+i*4}s linear ${i*3.5}s infinite`, transform:'rotate(-32deg)' }}/>
        ))}
        {/* Mushrooms */}
        {([{l:'10%',col:'#E84545'},{l:'55%',col:'#7B3F14'},{l:'78%',col:'#E87070'}] as {l:string,col:string}[]).map((m,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'7%', left:m.l, animation:`jbMushroomBob ${2+i*0.5}s ease-in-out ${i*0.8}s infinite` }}>
            <svg width="44" height="58" viewBox="0 0 44 58">
              <rect x="14" y="34" width="16" height="22" rx="4" fill="#EDD5A3"/>
              <ellipse cx="22" cy="34" rx="22" ry="16" fill={m.col}/>
              <circle cx="15" cy="27" r="4.5" fill="white" opacity="0.88"/>
              <circle cx="27" cy="24" r="3.5" fill="white" opacity="0.88"/>
              <circle cx="28" cy="33" r="3" fill="white" opacity="0.88"/>
            </svg>
          </div>
        ))}
        {/* Owl on branch */}
        <div style={{ position:'absolute', bottom:'17%', left:'18%', transformOrigin:'50% 100%', animation:'jbOwlSway 3.5s ease-in-out infinite' }}>
          <svg width="80" height="100" viewBox="0 0 80 100">
            {/* Branch */}
            <line x1="-20" y1="80" x2="100" y2="80" stroke="#5D3A1A" strokeWidth="9" strokeLinecap="round"/>
            <line x1="22" y1="80" x2="12" y2="96" stroke="#5D3A1A" strokeWidth="6" strokeLinecap="round"/>
            {/* Body */}
            <ellipse cx="40" cy="60" rx="24" ry="28" fill="#9B7A28"/>
            <ellipse cx="40" cy="68" rx="15" ry="18" fill="#F5DEB3"/>
            {/* Breast bars */}
            {[0,1,2,3].map(i=>(<line key={i} x1="28" y1={60+i*5} x2="52" y2={60+i*5} stroke="#C4A03A" strokeWidth="1.2" opacity="0.5"/>))}
            {/* Head */}
            <circle cx="40" cy="30" r="22" fill="#9B7A28"/>
            {/* Ear tufts */}
            <polygon points="28,14 24,2 32,12" fill="#7A5E1A"/>
            <polygon points="52,14 56,2 48,12" fill="#7A5E1A"/>
            {/* Eye whites */}
            <circle cx="30" cy="30" r="11" fill="#F5DEB3"/>
            <circle cx="50" cy="30" r="11" fill="#F5DEB3"/>
            {/* Eyes with blink */}
            <g style={{ transformBox:'fill-box', transformOrigin:'center', animation:'jbOwlBlink 4.5s ease-in-out infinite' }}>
              <circle cx="30" cy="30" r="8" fill="#3D2B1F"/>
              <circle cx="27" cy="27" r="2.5" fill="white"/>
            </g>
            <g style={{ transformBox:'fill-box', transformOrigin:'center', animation:'jbOwlBlink 4.5s ease-in-out 0.12s infinite' }}>
              <circle cx="50" cy="30" r="8" fill="#3D2B1F"/>
              <circle cx="47" cy="27" r="2.5" fill="white"/>
            </g>
            {/* Beak */}
            <polygon points="40,32 35,40 45,40" fill="#FF9800"/>
            {/* Wing hints */}
            <ellipse cx="18" cy="58" rx="8" ry="18" fill="#7A5E1A" opacity="0.6"/>
            <ellipse cx="62" cy="58" rx="8" ry="18" fill="#7A5E1A" opacity="0.6"/>
            {/* Talons */}
            <line x1="32" y1="80" x2="28" y2="88" stroke="#FF9800" strokeWidth="2.2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="22" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="32" y2="94" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="40" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="80" x2="52" y2="88" stroke="#FF9800" strokeWidth="2.2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="40" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="48" y2="94" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="58" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
        {/* Sparkle emojis */}
        {Array.from({length:8}).map((_,i)=>(
          <span key={i} style={{ position:'absolute', left:`${noise(i+20,90)+5}%`, top:`${noise(i+30,60)+8}%`, fontSize:10+noise(i,8), animation:`jbTwinkle ${2+noise(i,3)}s ease-in-out ${-noise(i,3)}s infinite` }}>✨</span>
        ))}
      </>)}

      {/* ══════════════ KAWAII OCEAN ══════════════ */}
      {type === 'kawaii_ocean' && (<>
        {/* Sun (top-left) */}
        <div style={{ position:'absolute', top:26, left:26, animation:'jbSunBob 5s ease-in-out infinite' }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <g style={{ transformOrigin:'36px 36px', animation:'jbSunRays 12s linear infinite' }}>
              {[0,45,90,135,180,225,270,315].map((d,i)=>(
                <polygon key={i} points="34,5 38,5 36,0" fill="#FFD600"
                  style={{ transformOrigin:'36px 36px', transform:`rotate(${d}deg)` }}/>
              ))}
            </g>
            <circle cx="36" cy="36" r="20" fill="#FFE22A" stroke="#FFD600" strokeWidth="1.5"/>
            <ellipse cx="30" cy="34" rx="2.8" ry="3.2" fill="#7B4F28"/>
            <ellipse cx="42" cy="34" rx="2.8" ry="3.2" fill="#7B4F28"/>
            <path d="M30,43 Q36,50 42,43" stroke="#7B4F28" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <ellipse cx="25" cy="40" rx="5" ry="3.5" fill="#FF7043" opacity="0.4"/>
            <ellipse cx="47" cy="40" rx="5" ry="3.5" fill="#FF7043" opacity="0.4"/>
          </svg>
        </div>
        {/* Cloud 1 */}
        <div style={{ position:'absolute', top:'10%', left:'28%', animation:'jbCloudFloat 9s ease-in-out infinite' }}>
          <svg width="100" height="52" viewBox="0 0 100 52">
            <ellipse cx="50" cy="36" rx="38" ry="16" fill="white" opacity="0.9"/>
            <ellipse cx="32" cy="30" rx="22" ry="18" fill="white" opacity="0.9"/>
            <ellipse cx="68" cy="28" rx="20" ry="16" fill="white" opacity="0.9"/>
          </svg>
        </div>
        {/* Cloud 2 */}
        <div style={{ position:'absolute', top:'6%', right:'10%', animation:'jbCloudFloat 13s ease-in-out 2s infinite' }}>
          <svg width="78" height="40" viewBox="0 0 78 40">
            <ellipse cx="39" cy="28" rx="30" ry="13" fill="white" opacity="0.85"/>
            <ellipse cx="23" cy="22" rx="18" ry="14" fill="white" opacity="0.85"/>
            <ellipse cx="55" cy="20" rx="16" ry="12" fill="white" opacity="0.85"/>
          </svg>
        </div>
        {/* Ocean waves */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'48%', overflow:'hidden' }}>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 4s linear infinite' }}>
            <path d="M0,80 Q50,48 100,80 Q150,112 200,80 Q250,48 300,80 Q350,112 400,80 Q450,48 500,80 Q550,112 600,80 Q650,48 700,80 Q750,112 780,80 L780,220 L0,220 Z" fill="rgba(74,158,240,0.35)"/>
          </svg>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 6s linear 1s infinite' }}>
            <path d="M0,100 Q50,68 100,100 Q150,132 200,100 Q250,68 300,100 Q350,132 400,100 Q450,68 500,100 Q550,132 600,100 Q650,68 700,100 Q750,132 780,100 L780,220 L0,220 Z" fill="rgba(50,130,220,0.45)"/>
          </svg>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 8s linear 0.5s infinite' }}>
            <path d="M0,120 Q50,88 100,120 Q150,152 200,120 Q250,88 300,120 Q350,152 400,120 Q450,88 500,120 Q550,152 600,120 Q650,88 700,120 Q750,152 780,120 L780,220 L0,220 Z" fill="rgba(30,110,200,0.55)"/>
          </svg>
        </div>
        {/* Fish */}
        {([{t:'54%',l:'5%',col:'#FF6B6B',d:0,dur:7},{t:'62%',l:'38%',col:'#4D9DE0',d:1.5,dur:9},{t:'70%',l:'60%',col:'#FFE033',d:0.8,dur:6}] as {t:string,l:string,col:string,d:number,dur:number}[]).map((f,i)=>(
          <div key={i} style={{ position:'absolute', top:f.t, left:f.l, animation:`jbFishSwim ${f.dur}s ease-in-out ${f.d}s infinite` }}>
            <svg width="44" height="28" viewBox="0 0 44 28">
              <polygon points="38,14 50,5 50,23" fill={f.col}/>
              <ellipse cx="22" cy="14" rx="18" ry="11" fill={f.col}/>
              <ellipse cx="16" cy="14" rx="7" ry="5" fill={f.col} opacity="0.7"/>
              <circle cx="12" cy="10" r="3.5" fill="white"/>
              <circle cx="11" cy="10" r="2" fill="#333"/>
            </svg>
          </div>
        ))}
        {/* Bubbles */}
        {Array.from({length:10}).map((_,i)=>{
          const s = 5+noise(i,9);
          return <div key={i} style={{ position:'absolute', bottom:`${18+noise(i,20)}%`, left:`${noise(i,88)+6}%`, width:s, height:s, borderRadius:'50%', border:`1.5px solid rgba(74,144,226,0.55)`, background:'rgba(255,255,255,0.22)', animation:`jbBubbleUp ${3+noise(i,4)}s ease-out ${-noise(i,4)}s infinite` }}/>;
        })}
        {/* Seabed sandy strip */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:28, background:'linear-gradient(180deg,rgba(240,200,140,0) 0%,rgba(220,180,110,0.6) 100%)' }}/>
        {/* Starfish + seashell */}
        <span style={{ position:'absolute', bottom:'3%', left:'22%', fontSize:20, opacity:0.7 }}>⭐</span>
        <span style={{ position:'absolute', bottom:'2.5%', left:'68%', fontSize:18, opacity:0.65 }}>🐚</span>
      </>)}

      {/* ══════════════ CAMPFIRE NIGHT ══════════════ */}
      {type === 'campfire_anim' && (<>
        {Array.from({length:24}).map((_,i) => { const s=1+noise(i,2.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,65)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.85)', animation:`jbTwinkle ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:0, left:'20%', width:'60%', height:100, background:'radial-gradient(ellipse,rgba(255,100,20,.28),transparent)', filter:'blur(22px)', zIndex:1 }}/>
        {[{left:'43%',w:20,h:52,dur:.72,dl:0},{left:'47%',w:14,h:68,dur:.88,dl:.1},{left:'50%',w:22,h:78,dur:.65,dl:.05},{left:'54%',w:14,h:62,dur:.9,dl:.15},{left:'57%',w:16,h:48,dur:.76,dl:.2}].map((fl,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'8%', left:fl.left, width:fl.w, height:fl.h, background:'radial-gradient(ellipse at 50% 100%,#ff6a00,#ff4500 40%,rgba(255,120,0,.28) 82%,transparent)', borderRadius:'50% 50% 30% 30%', filter:'blur(3px)', animation:`jbCampFlicker ${fl.dur}s ease-in-out ${fl.dl}s infinite`, zIndex:2 }}/>
        ))}
        {Array.from({length:18}).map((_,i) => { const s=2+noise(i,3); return <span key={i} style={{ position:'absolute', left:`${44+noise(i,14)}%`, bottom:'8%', width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#ffe066,#ff7e00)', boxShadow:'0 0 6px rgba(255,140,30,.8)', willChange:'transform', animation:`jbRise ${2.5+noise(i+5,3.5)}s ease-out ${-noise(i,4)}s infinite`, zIndex:3 }}/>; })}
        <div style={{ position:'absolute', bottom:'7%', left:'42%', width:'16%', height:10, background:'#2a1506', borderRadius:6, zIndex:2 }}/>
      </>)}

      {/* ══════════════ BLINKING MOON ══════════════ */}
      {type === 'moonblink' && (<>
        {Array.from({length:35}).map((_,i) => { const s=1+noise(i,2.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,90)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.5+noise(i+4,4)}s ease-in-out ${-noise(i,5)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'8%', right:'12%', animation:'jbMoonPulse 4s ease-in-out infinite', zIndex:2 }}>
          <div style={{ width:100, height:100, borderRadius:'50%', background:'radial-gradient(circle at 35% 35%,#fffde0,#ffe8a0 60%,#d4bc60)', boxShadow:'0 0 40px 10px rgba(240,220,100,.35)' }}/>
        </div>
        <div style={{ position:'absolute', top:'16%', left:'-15%', width:'45%', height:50, background:'rgba(180,200,240,.07)', borderRadius:'50%', filter:'blur(18px)', animation:'jbCloudDrift 14s ease-in-out infinite', zIndex:1 }}/>
        <div style={{ position:'absolute', top:'22%', left:'55%', width:'35%', height:40, background:'rgba(180,200,240,.05)', borderRadius:'50%', filter:'blur(14px)', animation:'jbCloudDrift 18s ease-in-out 3s infinite', zIndex:1 }}/>
      </>)}

      {/* ══════════════ OWL & TREE ══════════════ */}
      {type === 'owl_tree' && (<>
        {Array.from({length:28}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,70)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.8)', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'6%', right:'10%', width:72, height:72, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e8d890 60%,#c8ba60)', boxShadow:'0 0 28px 8px rgba(230,210,80,.3)', animation:'jbMoonGlow 6s ease-in-out infinite', zIndex:2 }}/>
        <div style={{ position:'absolute', bottom:0, left:'18%', zIndex:3 }}>
          <svg width="200" height="420" viewBox="0 0 200 420" style={{ overflow:'visible' }}>
            <rect x="86" y="200" width="28" height="220" rx="8" fill="#120900"/>
            <path d="M100,250 Q42,215 8,190" stroke="#120900" strokeWidth="18" fill="none" strokeLinecap="round"/>
            <path d="M100,215 Q152,178 182,155" stroke="#120900" strokeWidth="15" fill="none" strokeLinecap="round"/>
            <path d="M42,215 Q8,182 -8,162" stroke="#120900" strokeWidth="10" fill="none" strokeLinecap="round"/>
            <path d="M100,170 Q140,138 162,120" stroke="#120900" strokeWidth="11" fill="none" strokeLinecap="round"/>
          </svg>
          <div style={{ position:'absolute', top:132, left:126, animation:'jbOwlSway 4.5s ease-in-out infinite', transformOrigin:'50% 100%' }}>
            <svg width="52" height="65" viewBox="0 0 52 65">
              <ellipse cx="26" cy="46" rx="17" ry="19" fill="#7B5C22"/>
              <ellipse cx="26" cy="53" rx="11" ry="13" fill="#E8C97A"/>
              <circle cx="26" cy="24" r="19" fill="#7B5C22"/>
              <polygon points="19,11 14,1 23,9" fill="#5a4012"/><polygon points="33,11 38,1 29,9" fill="#5a4012"/>
              <circle cx="17" cy="24" r="9.5" fill="#E8C97A"/><circle cx="35" cy="24" r="9.5" fill="#E8C97A"/>
              <g style={{ transformBox:'fill-box',transformOrigin:'center',animation:'jbOwlBlink2 5.5s ease-in-out infinite' }}><circle cx="17" cy="24" r="7" fill="#2d1e0e"/><circle cx="14.5" cy="21" r="2.2" fill="white"/></g>
              <g style={{ transformBox:'fill-box',transformOrigin:'center',animation:'jbOwlBlink2 5.5s ease-in-out 0.18s infinite' }}><circle cx="35" cy="24" r="7" fill="#2d1e0e"/><circle cx="32.5" cy="21" r="2.2" fill="white"/></g>
              <polygon points="26,27 21,35 31,35" fill="#e08000"/>
            </svg>
          </div>
        </div>
        {Array.from({length:12}).map((_,i) => { const dx=(noise(i+1,70)-35).toFixed(1); const dy=(noise(i+2,70)-35).toFixed(1); const s=3+noise(i,4); return <span key={i} style={{ position:'absolute', left:`${noise(i,80)+5}%`, top:`${noise(i+8,75)+10}%`, width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#d4ff80,#88ff44)', boxShadow:`0 0 ${5+noise(i,7)}px rgba(150,255,70,.9)`, ['--dx' as any]:`${dx}px`, ['--dy' as any]:`${dy}px`, animation:`jbFirefly ${3+noise(i+3,4)}s ease-in-out ${-noise(i+1,5)}s infinite` }}/>; })}
        {Array.from({length:8}).map((_,i) => (<span key={i} style={{ position:'absolute', left:`${noise(i,95)+2}%`, top:0, fontSize:10+noise(i,8), animation:`jbSakura ${6+noise(i,5)}s linear ${-noise(i,7)}s infinite` }}>🍃</span>))}
      </>)}

      {/* ══════════════ MAGIC FOREST ══════════════ */}
      {type === 'mushroom_forest' && (<>
        {Array.from({length:5}).map((_,i) => (<div key={i} style={{ position:'absolute', bottom:`${i*6}%`, left:'-10%', width:'120%', height:60, background:'rgba(0,180,100,.04)', filter:'blur(20px)', borderRadius:'50%', animation:`jbMist ${7+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>))}
        {[{left:'12%',col:'rgba(0,220,100,.18)'},{left:'42%',col:'rgba(80,255,180,.15)'},{left:'70%',col:'rgba(0,200,80,.18)'},{left:'84%',col:'rgba(100,255,160,.13)'}].map((g,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'10%', left:g.left, width:60, height:60, borderRadius:'50%', background:g.col, filter:'blur(20px)', animation:`jbMushroomGlw ${2.5+i*0.6}s ease-in-out ${i*0.8}s infinite` }}/>
        ))}
        {[{l:'8%',cc:'#E84545',bc:'#EDD5A3'},{l:'32%',cc:'#7B3F14',bc:'#EDD5A3'},{l:'58%',cc:'#E84545',bc:'#EDD5A3'},{l:'78%',cc:'#8B2BE2',bc:'#E8D5A3'}].map((m,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'8%', left:m.l, animation:`jbMushroomBob ${2.2+i*0.4}s ease-in-out ${i*0.7}s infinite` }}>
            <svg width="42" height="56" viewBox="0 0 42 56"><rect x="14" y="32" width="14" height="22" rx="4" fill={m.bc}/><ellipse cx="21" cy="32" rx="21" ry="15" fill={m.cc}/><circle cx="14" cy="25" r="4" fill="white" opacity="0.85"/><circle cx="25" cy="23" r="3.2" fill="white" opacity="0.85"/><circle cx="27" cy="32" r="2.5" fill="white" opacity="0.85"/></svg>
          </div>
        ))}
        {Array.from({length:16}).map((_,i) => { const s=2.5+noise(i,3.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,92)+4}%`, bottom:`${noise(i,30)+5}%`, width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#b0ffcc,#50ff90)', boxShadow:`0 0 ${5+noise(i,6)}px rgba(80,255,140,.7)`, willChange:'transform', animation:`jbSporeUp ${4+noise(i+3,4)}s ease-out ${-noise(i,5)}s infinite` }}/>; })}
      </>)}

      {/* ══════════════ DEEP OCEAN ══════════════ */}
      {type === 'underwater' && (<>
        {[{l:'5%',w:120},{l:'35%',w:90},{l:'60%',w:140},{l:'80%',w:80}].map((c,i)=>(<div key={i} style={{ position:'absolute', top:0, left:c.l, width:c.w, height:80, background:'rgba(60,140,220,.08)', borderRadius:'50%', filter:'blur(22px)', animation:`jbAurora ${5+i*2}s ease-in-out ${-i*1.5}s infinite` }}/>))}
        {[{top:'38%',col:'#FF6B6B',dur:8,dl:0},{top:'52%',col:'#4D9DE0',dur:11,dl:2},{top:'65%',col:'#FFE033',dur:7,dl:1},{top:'46%',col:'#FF85C0',dur:9,dl:3.5}].map((f,i)=>(
          <div key={i} style={{ position:'absolute', top:f.top, left:'5%', animation:`jbFishDrift ${f.dur}s ease-in-out ${f.dl}s infinite` }}>
            <svg width="42" height="26" viewBox="0 0 42 26"><polygon points="36,13 44,5 44,21" fill={f.col}/><ellipse cx="20" cy="13" rx="17" ry="10" fill={f.col}/><circle cx="11" cy="9" r="3.5" fill="white"/><circle cx="10" cy="9" r="2" fill="#222"/></svg>
          </div>
        ))}
        {Array.from({length:18}).map((_,i) => { const s=4+noise(i,9); return <span key={i} style={{ position:'absolute', bottom:`${noise(i,30)+5}%`, left:`${noise(i,90)+5}%`, width:s, height:s, borderRadius:'50%', border:'1.5px solid rgba(100,180,255,.5)', background:'rgba(255,255,255,.18)', animation:`jbBubbleDrift ${3.5+noise(i+2,4)}s ease-out ${-noise(i,5)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:35, background:'linear-gradient(180deg,rgba(20,60,120,0) 0%,rgba(10,40,90,.6) 100%)' }}/>
        <span style={{ position:'absolute', bottom:'3%', left:'18%', fontSize:18, opacity:.65 }}>🐚</span>
        <span style={{ position:'absolute', bottom:'2.5%', left:'62%', fontSize:16, opacity:.6 }}>⭐</span>
        <span style={{ position:'absolute', bottom:'4%', right:'12%', fontSize:20, opacity:.6 }}>🌿</span>
      </>)}

      {/* ══════════════ METEOR SHOWER ══════════════ */}
      {type === 'shooting_stars' && (<>
        {Array.from({length:50}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.5+noise(i+4,4)}s ease-in-out ${-noise(i,5)}s infinite` }}/>; })}
        {Array.from({length:6}).map((_,i) => (<div key={i} style={{ position:'absolute', top:`${5+i*8}%`, right:`${noise(i+5,25)+5}%`, width:110, height:2, background:'linear-gradient(90deg,rgba(255,255,255,.95),transparent)', borderRadius:2, animation:`jbShootMeteor ${6+i*3.5}s linear ${i*2.8}s infinite`, transform:'rotate(-32deg)' }}/>))}
        <div style={{ position:'absolute', top:'5%', left:'8%', width:65, height:65, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e6d280 60%,#c0a840)', boxShadow:'0 0 22px 6px rgba(220,200,80,.28)', animation:'jbMoonGlow 6s ease-in-out infinite', zIndex:2 }}/>
      </>)}

      {/* ══════════════ AUTUMN FOREST ══════════════ */}
      {type === 'autumn_forest' && (<>
        <div style={{ position:'absolute', top:0, left:'15%', width:'70%', height:180, background:'radial-gradient(ellipse,rgba(240,130,20,.18),transparent)', filter:'blur(30px)', zIndex:0 }}/>
        {Array.from({length:4}).map((_,i) => (<div key={i} style={{ position:'absolute', bottom:`${i*5}%`, left:'-10%', width:'120%', height:55, background:'rgba(180,120,60,.06)', filter:'blur(16px)', borderRadius:'50%', animation:`jbMist ${7+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>))}
        {[{l:'5%',w:22,h:200},{l:'20%',w:16,h:160},{l:'72%',w:18,h:185},{l:'86%',w:24,h:210}].map((tr,i)=>(<div key={i} style={{ position:'absolute', bottom:0, left:tr.l, width:tr.w, height:tr.h, background:'#0d0500', borderRadius:'4px 4px 0 0', zIndex:1 }}/>))}
        {Array.from({length:24}).map((_,i) => { const leaves=['🍂','🍁','🍃']; return <span key={i} style={{ position:'absolute', left:`${noise(i,95)+2}%`, top:0, fontSize:10+noise(i,10), animation:`jbAutumnLeaf ${5+noise(i+4,7)}s linear ${-noise(i,9)}s infinite`, zIndex:2 }}>{leaves[i%3]}</span>; })}
      </>)}

      {/* ══════════════ SUNRISE DRIFT ══════════════ */}
      {type === 'hot_balloon' && (<>
        {[{t:'15%',l:'5%',w:110},{t:'8%',l:'60%',w:90},{t:'28%',l:'30%',w:80}].map((c,i)=>(
          <div key={i} style={{ position:'absolute', top:c.t, left:c.l, animation:`jbCloudDrift ${9+i*3}s ease-in-out ${i*2}s infinite`, zIndex:1 }}>
            <svg width={c.w} height={Math.round(c.w*.5)} viewBox={`0 0 ${c.w} ${Math.round(c.w*.5)}`}>
              <ellipse cx={c.w/2} cy={Math.round(c.w*.38)} rx={c.w/2-4} ry={Math.round(c.w*.18)} fill="white" opacity="0.8"/>
              <ellipse cx={Math.round(c.w*.32)} cy={Math.round(c.w*.3)} rx={Math.round(c.w*.22)} ry={Math.round(c.w*.2)} fill="white" opacity="0.8"/>
              <ellipse cx={Math.round(c.w*.68)} cy={Math.round(c.w*.28)} rx={Math.round(c.w*.2)} ry={Math.round(c.w*.18)} fill="white" opacity="0.8"/>
            </svg>
          </div>
        ))}
        <div style={{ position:'absolute', top:'12%', left:'28%', animation:'jbBalloonFloat 8s ease-in-out infinite', zIndex:3 }}>
          <svg width="90" height="130" viewBox="0 0 90 130">
            <ellipse cx="45" cy="52" rx="40" ry="46" fill="#FF5757"/>
            <path d="M5,52 Q45,-6 85,52" fill="#FFCC00" opacity="0.9"/>
            <ellipse cx="34" cy="52" rx="6" ry="46" fill="rgba(255,255,255,0.12)"/>
            <ellipse cx="56" cy="52" rx="5" ry="46" fill="rgba(0,0,0,0.08)"/>
            <line x1="35" y1="97" x2="30" y2="116" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="55" y1="97" x2="60" y2="116" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="35" y1="97" x2="45" y2="109" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="55" y1="97" x2="45" y2="109" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <rect x="30" y="109" width="30" height="21" rx="5" fill="#8B6A1A"/>
            <line x1="35" y1="109" x2="35" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
            <line x1="45" y1="109" x2="45" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
            <line x1="55" y1="109" x2="55" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
          </svg>
        </div>
        {Array.from({length:4}).map((_,i)=>(<div key={i} style={{ position:'absolute', top:`${12+i*8}%`, left:'-15%', animation:`jbBirdFly ${8+i*3}s linear ${i*4}s infinite`, fontSize:16, zIndex:2 }}>🕊️</div>))}
        <div style={{ position:'absolute', bottom:'26%', right:'14%', width:70, height:70, borderRadius:'50%', background:'radial-gradient(circle,#ffe066,#ffb800 60%,rgba(255,160,0,.3))', boxShadow:'0 0 40px 12px rgba(255,180,0,.35)', zIndex:0 }}/>
      </>)}

      {/* ══════════════ SNOW GLOBE ══════════════ */}
      {type === 'snow_globe' && (<>
        <div style={{ position:'absolute', top:'30%', left:'20%', width:'60%', height:'40%', background:'radial-gradient(ellipse,rgba(255,230,180,.22),transparent)', filter:'blur(30px)', animation:'jbGlobeGlow 5s ease-in-out infinite', zIndex:0 }}/>
        {Array.from({length:30}).map((_,i) => { const s=3+noise(i,5); const fl=['❄','❅','❆','·']; return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:0, fontSize:s, color:'rgba(255,255,255,0.75)', animation:`jbSnowSlow ${5+noise(i+5,6)}s linear ${-noise(i+2,7)}s infinite` }}>{fl[i%4]}</span>; })}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:50, background:'linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.45) 100%)' }}/>
        <div style={{ position:'absolute', bottom:'10%', left:'33%', zIndex:2 }}>
          <svg width="52" height="62" viewBox="0 0 52 62"><polygon points="26,2 4,60 48,60" fill="#3A7D44"/><polygon points="26,18 8,60 44,60" fill="#2d6138"/><rect x="22" y="55" width="8" height="10" rx="2" fill="#5D3A1A"/></svg>
        </div>
        <div style={{ position:'absolute', bottom:'10%', left:'56%', zIndex:2 }}>
          <svg width="38" height="48" viewBox="0 0 38 48"><polygon points="19,2 3,47 35,47" fill="#4A8F5A"/><rect x="16" y="43" width="6" height="8" rx="1.5" fill="#5D3A1A"/></svg>
        </div>
        <div style={{ position:'absolute', bottom:'24%', left:'33%', width:52, height:14, background:'rgba(255,255,255,.5)', borderRadius:'50%', filter:'blur(4px)', zIndex:3 }}/>
      </>)}

      {/* ══════════════ LANTERN FESTIVAL ══════════════ */}
      {type === 'lantern_sky' && (<>
        {Array.from({length:30}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,80)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'6%', right:'8%', width:60, height:60, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e8d880 60%,#c8b060)', boxShadow:'0 0 22px 5px rgba(220,200,80,.25)', animation:'jbMoonGlow 5s ease-in-out infinite', zIndex:2 }}/>
        {Array.from({length:8}).map((_,i) => { const sz=18+noise(i,16); return (
          <div key={i} style={{ position:'absolute', bottom:`${noise(i,20)+5}%`, left:`${noise(i,90)+5}%`, animation:`jbLanternRise ${8+noise(i+3,7)}s ease-in ${-noise(i,10)}s infinite`, zIndex:3 }}>
            <span style={{ fontSize:sz, animation:`jbLanternSway ${2+noise(i,2)}s ease-in-out ${-noise(i,2)}s infinite`, display:'inline-block', filter:`drop-shadow(0 0 ${5+noise(i,8)}px rgba(255,160,50,.7))` }}>🏮</span>
          </div>
        ); })}
      </>)}

      {/* ── Cozy: warm café with rising steam ── */}
      {type === 'cozy_cafe' && (<>
        <div style={{ position:'absolute', bottom:'-8%', left:'50%', transform:'translateX(-50%)', width:'140%', height:'42%', background:'radial-gradient(ellipse at 50% 100%, rgba(255,180,90,0.20), transparent 70%)' }}/>
        {/* the mug */}
        <div style={{ position:'absolute', bottom:'14%', left:'50%', transform:'translateX(-50%)', fontSize:64, filter:'drop-shadow(0 4px 12px rgba(0,0,0,0.5))' }}>☕</div>
        {Array.from({length:7}).map((_,i)=>{ const x=44+noise(i,12); return (
          <span key={i} style={{ position:'absolute', bottom:'30%', left:`${x}%`, width:5, height:34, borderRadius:'40%', background:'linear-gradient(transparent, rgba(255,238,214,0.5))', filter:'blur(2px)', animation:`jbSteamRise ${3+noise(i+2,2.5)}s ease-out ${-noise(i,3)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: raindrops sliding down a windowpane ── */}
      {type === 'rain_window' && (<>
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 30% 20%, rgba(120,170,220,0.10), transparent 60%)' }}/>
        {Array.from({length:26}).map((_,i)=>{ const s=3+noise(i,5); return (
          <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:0, width:s, height:s*2.4, borderRadius:'50% 50% 50% 50%/60% 60% 40% 40%', background:'rgba(180,210,245,0.30)', boxShadow:'0 0 4px rgba(180,210,245,0.25)', animation:`jbDropSlide ${5+noise(i+4,6)}s linear ${-noise(i,7)}s infinite` }}/>
        ); })}
        {Array.from({length:14}).map((_,i)=>{ const s=2+noise(i,3); return (
          <span key={`d${i}`} style={{ position:'absolute', left:`${noise(i+3,100)}%`, top:`${noise(i+5,100)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(190,215,245,0.22)' }}/>
        ); })}
      </>)}

      {/* ── Cozy: dandelion seeds drifting up ── */}
      {type === 'dandelion' && (<>
        {Array.from({length:16}).map((_,i)=>{ const dx=(noise(i,60)-30); return (
          <span key={i} style={{ position:'absolute', bottom:'-4%', left:`${noise(i,100)}%`, fontSize:11+noise(i,8), ['--dx' as any]:`${dx}px`, animation:`jbSeedDrift ${9+noise(i+2,7)}s linear ${-noise(i,9)}s infinite` }}>🌱</span>
        ); })}
        {Array.from({length:10}).map((_,i)=>{ const dx=(noise(i+4,50)-25); return (
          <span key={`p${i}`} style={{ position:'absolute', bottom:'-4%', left:`${noise(i+6,100)}%`, ['--dx' as any]:`${dx}px`, width:4, height:4, borderRadius:'50%', background:'rgba(255,255,255,0.8)', boxShadow:'0 0 4px rgba(255,255,255,0.6)', animation:`jbSeedDrift ${8+noise(i,6)}s linear ${-noise(i+2,8)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: glowing jellyfish drifting upward ── */}
      {type === 'jellyfish' && (<>
        {Array.from({length:9}).map((_,i)=>{ const sz=26+noise(i,26); const hue=i%2?'#8fd4ff':'#c9a0ff'; return (
          <div key={i} style={{ position:'absolute', bottom:'-10%', left:`${noise(i,92)+2}%`, animation:`jbJellyRise ${11+noise(i+2,9)}s linear ${-noise(i,11)}s infinite` }}>
            <div style={{ animation:`jbJellyPulse ${2.4+noise(i,1.6)}s ease-in-out infinite` }}>
              <div style={{ width:sz, height:sz*0.72, borderRadius:'50% 50% 42% 42%', background:`radial-gradient(circle at 50% 30%, ${hue}, ${hue}44)`, boxShadow:`0 0 ${10+noise(i,10)}px ${hue}88` }}/>
              {Array.from({length:4}).map((_,j)=>(
                <span key={j} style={{ position:'absolute', top:'62%', left:`${20+j*20}%`, width:2, height:sz*0.7, background:`linear-gradient(${hue}aa, transparent)`, borderRadius:2 }}/>
              ))}
            </div>
          </div>
        ); })}
      </>)}

      {/* ── Cozy: boba bubbles rising ── */}
      {type === 'boba' && (<>
        {Array.from({length:22}).map((_,i)=>{ const s=8+noise(i,16); const cols=['#6b4a3a','#c98b6b','#3a2820','#8a5a44']; return (
          <span key={i} style={{ position:'absolute', bottom:'-6%', left:`${noise(i,100)}%`, width:s, height:s, borderRadius:'50%', background:`radial-gradient(circle at 35% 30%, rgba(255,255,255,0.6), ${cols[i%cols.length]})`, animation:`jbBobaUp ${8+noise(i+2,7)}s linear ${-noise(i,8)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: little cabin with a glowing window and gentle snow ── */}
      {type === 'cozy_cabin' && (<>
        {Array.from({length:30}).map((_,i)=>{ const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,60)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        {Array.from({length:18}).map((_,i)=>{ const s=2+noise(i,3); return <span key={`s${i}`} style={{ position:'absolute', left:`${noise(i+2,100)}%`, top:0, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.8)', animation:`jbSnowSlow ${7+noise(i+5,6)}s linear ${-noise(i,7)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:'12%', left:'50%', transform:'translateX(-50%)', fontSize:60, filter:'drop-shadow(0 4px 10px rgba(0,0,0,0.6))' }}>🏡</div>
        <div style={{ position:'absolute', bottom:'22%', left:'50%', transform:'translateX(-50%)', width:34, height:34, borderRadius:'50%', background:'radial-gradient(circle, rgba(255,196,117,0.6), transparent 70%)', animation:'jbWindowGlow 3.5s ease-in-out infinite' }}/>
      </>)}

      {/* ── Cozy: string of warm fairy lights ── */}
      {type === 'fairy_lights' && (<>
        <svg style={{ position:'absolute', top:0, left:0, width:'100%', height:60 }} preserveAspectRatio="none" viewBox="0 0 100 30">
          <path d="M0 6 Q 12 22 25 8 T 50 8 T 75 8 T 100 6" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.5"/>
        </svg>
        {Array.from({length:12}).map((_,i)=>{ const cols=['#ffd27a','#ff9ec7','#9ad0ff','#c6f7a0']; const top=8+(i%2?10:0)+noise(i,4); return (
          <span key={i} style={{ position:'absolute', top:`${top}px`, left:`${5+i*8}%`, width:9, height:9, borderRadius:'50%', background:cols[i%cols.length], boxShadow:`0 0 10px ${cols[i%cols.length]}`, animation:`jbLightTwinkle ${1.6+noise(i,1.8)}s ease-in-out ${-noise(i,2)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: koi swimming across a pond with ripples ── */}
      {type === 'koi_pond' && (<>
        {[0,1,2,3].map(i=>(
          <span key={i} style={{ position:'absolute', top:`${18+i*20}%`, left:0, fontSize:26+noise(i,12), filter:'drop-shadow(0 2px 6px rgba(0,0,0,0.5))', animation:`jbKoiSwim ${14+noise(i+2,10)}s linear ${-noise(i,12)}s infinite` }}>🐟</span>
        ))}
        {Array.from({length:7}).map((_,i)=>(
          <span key={`r${i}`} style={{ position:'absolute', top:`${noise(i,90)}%`, left:`${noise(i+3,90)}%`, width:30, height:30, borderRadius:'50%', border:'1.5px solid rgba(150,210,240,0.4)', animation:`jbRipple ${3+noise(i,3)}s ease-out ${-noise(i,4)}s infinite` }}/>
        ))}
      </>)}

      {/* ── Cozy: bunny on a glowing moon ── */}
      {type === 'moon_bunny' && (<>
        {Array.from({length:34}).map((_,i)=>{ const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.8+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'16%', left:'50%', transform:'translateX(-50%)', width:120, height:120, borderRadius:'50%', background:'radial-gradient(circle at 40% 38%, #fdf3c8, #e7d590 62%, #cbb96e)', boxShadow:'0 0 50px 14px rgba(245,232,150,0.28)', animation:'jbMoonGlow 5s ease-in-out infinite' }}/>
        <div style={{ position:'absolute', top:'21%', left:'50%', transform:'translateX(-50%)', fontSize:40, animation:'jbBunnyBob 3.5s ease-in-out infinite' }}>🐰</div>
      </>)}

      {/* ── Cozy: sleepy cat by a warm lamp with drifting zzz ── */}
      {type === 'sleepy_cat' && (<>
        <div style={{ position:'absolute', bottom:'-6%', left:'50%', transform:'translateX(-50%)', width:'120%', height:'40%', background:'radial-gradient(ellipse at 50% 100%, rgba(255,170,120,0.18), transparent 70%)' }}/>
        <div style={{ position:'absolute', bottom:'16%', left:'52%', fontSize:56, filter:'drop-shadow(0 4px 10px rgba(0,0,0,0.55))' }}>🐱</div>
        {['💤','😴','💤'].map((z,i)=>(
          <span key={i} style={{ position:'absolute', bottom:'34%', left:`${58+i*3}%`, fontSize:14+i*3, animation:`jbZzz ${3.4+i*0.6}s ease-out ${-i*1.1}s infinite` }}>{z}</span>
        ))}
        <div style={{ position:'absolute', bottom:'18%', left:'26%', fontSize:38, filter:'drop-shadow(0 0 16px rgba(255,196,117,0.6))' }}>🏮</div>
      </>)}

      {/* ═══════════ Islamic animated backgrounds ═══════════ */}

      {type === 'mosque_night' && (<>
        {Array.from({ length: 34 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,62)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'8%', right:'13%', fontSize:60, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'42%' }}>
          <g fill="#02040c">
            <rect x="0" y="118" width="400" height="32"/>
            <rect x="48" y="48" width="12" height="78"/><circle cx="54" cy="44" r="7"/>
            <rect x="340" y="48" width="12" height="78"/><circle cx="346" cy="44" r="7"/>
            <path d="M150 126 V78 a50 50 0 0 1 100 0 V126 Z"/>
            <path d="M200 20 a44 44 0 0 1 44 58 H156 A44 44 0 0 1 200 20 Z"/>
            <rect x="196" y="8" width="8" height="18"/>
            <rect x="108" y="92" width="36" height="34"/><path d="M126 74 a18 18 0 0 1 18 18 H108 a18 18 0 0 1 18 -18Z"/>
            <rect x="256" y="92" width="36" height="34"/><path d="M274 74 a18 18 0 0 1 18 18 H256 a18 18 0 0 1 18 -18Z"/>
          </g>
        </svg>
        <div style={{ position:'absolute', bottom:'0', left:'50%', transform:'translateX(-50%)', width:'90%', height:'30%', background:'radial-gradient(ellipse at 50% 100%, rgba(120,170,255,0.16), transparent 70%)' }}/>
      </>)}

      {type === 'crescent_glow' && (<>
        {Array.from({ length: 50 }).map((_, i) => { const s=1+noise(i,2.4); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.4+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'14%', left:'50%', transform:'translateX(-50%)', fontSize:96, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
      </>)}

      {type === 'ramadan_lantern' && (<>
        {Array.from({ length: 24 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#ffd9a0', animation:`jbTwinkle ${1.6+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        {[14,38,62,86].map((x,i)=>(
          <div key={i} style={{ position:'absolute', top:'-2%', left:`${x}%`, transformOrigin:'top center', animation:`jbLampSway ${3.2+i*0.5}s ease-in-out ${-i*0.6}s infinite` }}>
            <div style={{ width:1.5, height:`${12+noise(i,10)}vh`, background:'rgba(255,220,150,0.35)', margin:'0 auto' }}/>
            <div style={{ fontSize:34+ (i%2)*8, filter:'drop-shadow(0 0 14px rgba(255,180,90,0.75))', animation:`jbLampGlow ${2.4+i*0.4}s ease-in-out infinite` }}>🏮</div>
          </div>
        ))}
      </>)}

      {type === 'kaaba_tawaf' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,58)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:'22%', left:'50%', width:200, height:200, transform:'translate(-50%,-50%)', borderRadius:'50%', border:'2px dashed rgba(250,225,150,0.35)', animation:'jbTawafRing 18s linear infinite' }}/>
        <div style={{ position:'absolute', bottom:'22%', left:'50%', width:130, height:130, transform:'translate(-50%,-50%)', borderRadius:'50%', border:'1px solid rgba(250,225,150,0.2)', animation:'jbGeoSpinRev 24s linear infinite' }}/>
        <div style={{ position:'absolute', bottom:'10%', left:'50%', transform:'translateX(-50%)', fontSize:58, filter:'drop-shadow(0 0 18px rgba(250,220,140,0.5))' }}>🕋</div>
      </>)}

      {type === 'geo_pattern' && (<>
        <svg viewBox="0 0 100 100" style={{ position:'absolute', top:'42%', left:'50%', width:'70%', height:'70%', transform:'translate(-50%,-50%)', opacity:0.5, animation:'jbGeoSpin 40s linear infinite' }}>
          <g fill="none" stroke="rgba(120,230,180,0.6)" strokeWidth="0.8">
            <rect x="22" y="22" width="56" height="56"/>
            <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)"/>
            <circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="28"/>
          </g>
        </svg>
        <svg viewBox="0 0 100 100" style={{ position:'absolute', top:'42%', left:'50%', width:'44%', height:'44%', transform:'translate(-50%,-50%)', opacity:0.6, animation:'jbGeoSpinRev 28s linear infinite' }}>
          <g fill="none" stroke="rgba(160,245,205,0.7)" strokeWidth="1">
            <rect x="28" y="28" width="44" height="44"/>
            <rect x="28" y="28" width="44" height="44" transform="rotate(45 50 50)"/>
          </g>
        </svg>
        {Array.from({ length: 24 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(140,240,190,0.8)', animation:`jbGlitter ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
      </>)}

      {type === 'bismillah' && (<>
        {Array.from({ length: 28 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.6+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'40%', left:'50%', transform:'translate(-50%,-50%)', fontSize:84, color:'#f5e6a0', animation:'jbCalligGlow 4.5s ease-in-out infinite' }}>﷽</div>
      </>)}

      {type === 'fajr_dawn' && (<>
        <div style={{ position:'absolute', bottom:'26%', left:'50%', width:120, height:120, transform:'translateX(-50%)', borderRadius:'50%', background:'radial-gradient(circle, rgba(255,210,150,0.95), rgba(255,170,110,0.5) 55%, transparent 72%)', animation:'jbSunRise 7s ease-in-out infinite' }}/>
        <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'40%' }}>
          <g fill="#1a0e1c">
            <rect x="0" y="120" width="400" height="30"/>
            <rect x="300" y="36" width="14" height="90"/><path d="M307 22 a20 20 0 0 1 20 60 H287 a20 20 0 0 1 20 -60Z"/><rect x="303" y="12" width="8" height="12"/>
            <path d="M168 126 V86 a40 40 0 0 1 80 0 V126Z"/><path d="M208 40 a34 34 0 0 1 34 46 H174 a34 34 0 0 1 34 -46Z"/>
          </g>
        </svg>
      </>)}

      {type === 'desert_night' && (<>
        {Array.from({ length: 36 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'10%', left:'18%', fontSize:52, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        {Array.from({ length: 3 }).map((_, i) => (
          <span key={i} style={{ position:'absolute', top:`${8+i*12}%`, right:`${16+i*10}%`, width:2, height:2, borderRadius:'50%', background:'#fff', boxShadow:'0 0 6px 1px #fff', animation:`jbShootMeteor ${5+i*2}s ease-in ${-i*2.5}s infinite` }}/>
        ))}
        <div style={{ position:'absolute', bottom:0, left:'-10%', width:'70%', height:'26%', background:'#0a0a16', borderRadius:'50% 50% 0 0 / 100% 100% 0 0' }}/>
        <div style={{ position:'absolute', bottom:0, right:'-14%', width:'80%', height:'20%', background:'#060610', borderRadius:'50% 50% 0 0 / 100% 100% 0 0' }}/>
      </>)}

      {type === 'palm_oasis' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'9%', right:'14%', fontSize:50, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        {[10,78,40].map((x,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'4%', left:`${x}%`, fontSize:54+i*10, transformOrigin:'bottom center', filter:'brightness(0.25)', animation:`jbPalmSway ${4+i*0.7}s ease-in-out ${-i*0.5}s infinite` }}>🌴</div>
        ))}
        <div style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'14%', background:'linear-gradient(180deg,transparent,rgba(10,30,45,0.8))' }}/>
      </>)}

      {type === 'nur_light' && (<>
        <div style={{ position:'absolute', top:'-30%', left:'50%', width:'140%', height:'120%', transform:'translate(-50%,-50%)', background:'conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(250,235,170,0.10) 8deg, transparent 16deg, rgba(250,235,170,0.10) 24deg, transparent 32deg, rgba(250,235,170,0.10) 40deg, transparent 48deg)', animation:'jbRaySpin 60s linear infinite' }}/>
        <div style={{ position:'absolute', top:'-8%', left:'50%', transform:'translateX(-50%)', width:'70%', height:'40%', background:'radial-gradient(ellipse at 50% 0%, rgba(250,235,170,0.4), transparent 70%)', animation:'jbRayPulse 5s ease-in-out infinite' }}/>
        {Array.from({ length: 16 }).map((_, i) => { const s=2+noise(i,3); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, bottom:'-5%', width:s, height:s, borderRadius:'50%', background:'rgba(250,230,160,0.9)', boxShadow:'0 0 8px 1px rgba(250,230,160,0.6)', animation:`jbGoldFloat ${7+noise(i+4,6)}s linear ${-noise(i,6)}s infinite` }}/>; })}
      </>)}

      {type === 'green_dome' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,58)}%`, width:s, height:s, borderRadius:'50%', background:'#dfffce', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'12%', left:'16%', fontSize:40, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'44%', animation:'jbDomeGlow 5s ease-in-out infinite' }}>
          <g fill="#0a7a4a">
            <rect x="0" y="128" width="400" height="32"/>
            <rect x="150" y="70" width="100" height="58"/>
            <path d="M150 72 a50 46 0 0 1 100 0Z"/>
            <rect x="196" y="40" width="8" height="18"/><circle cx="200" cy="36" r="6" fill="#f5e6a0"/>
            <rect x="120" y="86" width="14" height="42"/><path d="M127 72 a12 12 0 0 1 12 14 H115 a12 12 0 0 1 12 -14Z"/>
            <rect x="266" y="86" width="14" height="42"/><path d="M273 72 a12 12 0 0 1 12 14 H261 a12 12 0 0 1 12 -14Z"/>
          </g>
        </svg>
      </>)}

    </div>
  );
};

// ── EntryCard ────────────────────────────────────────────────────────────
const EntryCard: React.FC<{
  entry: JournalEntry;
  index?:      number;
  onRead:      () => void;
  onEdit:      () => void;
  onToggleFav: () => void;
}> = ({ entry, index = 0, onRead, onEdit, onToggleFav }) => {
  const mood    = MOODS.find(m => m.id === entry.mood);
  const type    = ENTRY_TYPES.find(t => t.id === (entry as any).entryType);
  const preview = entry.body.replace(/\n/g,' ').trim().slice(0, 110) || (entry.voiceNoteId != null ? '🎙️ Voice note' : '');
  const accentCol = mood?.color || type?.color || '#8B5CF6';
  // Preview the card in the SAME font the entry was written in, so the diary list
  // reflects each note's chosen handwriting/serif rather than a uniform default.
  const entryFont = FONTS.find(f => f.id === (entry as any).font)?.css;
  const [justFav, setJustFav] = useState(false);

  return (
    <div className="relative bg-[#0e0e0e] border border-white/8 rounded-2xl overflow-hidden active:scale-[0.99] transition-all" onClick={onRead}>
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl" style={{ background: accentCol }}/>
      <div className="pl-4 pr-4 pt-3.5 pb-3">
        <div className="flex items-start gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {/* Mood — prominent pill */}
              {mood && (
                <span className="flex items-center gap-1 text-[12px] font-black px-2 py-0.5 rounded-full"
                  style={{ background: mood.bg, color: mood.color }}>
                  <span className="text-sm">{mood.emoji}</span>
                  {mood.label}
                </span>
              )}
              {type && (
                <span className="text-[12px] font-black px-1.5 py-0.5 rounded-md"
                  style={{ background: `${type.color}18`, color: type.color }}>
                  {type.emoji} {type.label}
                </span>
              )}
              {entry.isFavorite && <span className="text-xs">⭐</span>}
              {entry.voiceNoteId != null && <span className="text-xs">🎙️</span>}
              {entry.isDraft && <span className="text-[12px] font-black text-[#FAC775] bg-[#FAC775]/10 px-1.5 py-0.5 rounded">{L('DRAFT', 'مسودة')}</span>}
            </div>
            {entry.title
              ? <div className="font-black text-sm text-white leading-tight truncate" style={{ fontFamily: entryFont }}>{entry.title}</div>
              : <div className="text-xs text-white/50 leading-relaxed line-clamp-2" style={{ fontFamily: entryFont }}>{preview}</div>
            }
            {entry.title && preview && (
              <div className="text-[12px] text-white/40 mt-1 leading-relaxed line-clamp-2" style={{ fontFamily: entryFont }}>{preview}</div>
            )}
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0 ml-1">
            {/* Edit — animated "+" (replaces the old pencil) */}
            <button onClick={e => { e.stopPropagation(); onEdit(); }} aria-label={L('Edit', 'تعديل')}
              className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer active:scale-90 active:rotate-90 transition-transform"
              style={{ background: 'rgba(139,92,246,0.18)', border: '1px solid rgba(139,92,246,0.5)' }}>
              <span className="font-black leading-none animate-pulse" style={{ fontSize: 15, marginTop: -1, color: '#8B5CF6' }}>+</span>
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                if (!entry.isFavorite) { setJustFav(true); setTimeout(() => setJustFav(false), 450); }
                onToggleFav();
              }}
              className="text-sm cursor-pointer"
              style={{ opacity: entry.isFavorite ? 1 : 0.3, display: 'inline-block', animation: justFav ? 'jStarPop 0.45s ease' : undefined }}>
              ⭐
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {entry.tags.slice(0, 2).map(tag => (
            <span key={tag} className="text-[12px] text-white/35 font-bold">#{tag}</span>
          ))}
          <span className="text-[12px] text-white/20 ml-auto">{fmtSm(entry.createdAt)} · {entry.wordCount}w</span>
        </div>
      </div>
    </div>
  );
};

/** Loads a saved voice note from IndexedDB and plays it. Object URL is
 * revoked on unmount / id change — same lifecycle discipline as SavedQuotes'
 * video viewer. */
const VoiceNotePlayer: React.FC<{ id: number }> = ({ id }) => {
  const [url, setUrl]         = useState<string | null>(null);
  const [error, setError]     = useState(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [dur, setDur]         = useState(0);
  const audioRef              = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let current = true;
    let created: string | null = null;
    setUrl(null); setError(false); setPlaying(false); setElapsed(0); setDur(0);
    getAudioUrl(id).then(u => {
      if (!current) return;
      if (!u) { setError(true); return; }
      created = u; setUrl(u);
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; audioRef.current?.pause(); if (created) URL.revokeObjectURL(created); };
  }, [id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !url) return;
    audio.src = url;
    const onTime  = () => setElapsed(audio.currentTime);
    const onMeta  = () => setDur(audio.duration || 0);
    const onEnded = () => { setPlaying(false); setElapsed(0); audio.currentTime = 0; };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('ended', onEnded);
    };
  }, [url]);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play().catch(() => {}); setPlaying(true); }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * dur;
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2,'0')}`;
  const pct = dur > 0 ? (elapsed / dur) * 100 : 0;

  if (error) return <div className="text-[12px] font-bold text-[#E24B4A]">⚠️ {L('Voice note unavailable', 'الملاحظة الصوتية غير متاحة')}</div>;
  if (!url)  return <div className="text-[12px] opacity-40">{L('Loading…', 'جارٍ التحميل…')}</div>;

  return (
    <>
      <audio ref={audioRef} preload="metadata"/>
      <div className="flex items-center gap-2.5 w-full">
        <button onClick={togglePlay}
          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 active:scale-90 transition-transform"
          style={{ background: 'rgba(139,92,246,0.22)', border: '1px solid rgba(139,92,246,0.4)' }}>
          <span className="text-xs leading-none">{playing ? '⏸' : '▶'}</span>
        </button>
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <div className="h-1.5 rounded-full cursor-pointer overflow-hidden"
            style={{ background: 'rgba(255,255,255,0.1)' }}
            onClick={seek}>
            <div className="h-full rounded-full transition-all duration-100"
              style={{ width: `${pct}%`, background: '#8B5CF6' }}/>
          </div>
          <div className="flex justify-between text-[12px] font-bold" style={{ color: 'rgba(255,255,255,0.4)' }}>
            <span>{fmt(elapsed)}</span>
            <span>{fmt(dur)}</span>
          </div>
        </div>
      </div>
    </>
  );
};

// ────────────────────────────────────────────────────────────────────────
export const JournalTab: React.FC<JournalProps> = ({ state, onChangeState, onNavigate, onMenuOpen, triggerNew }) => {
  type View = 'list' | 'write' | 'read' | 'insights';
  const lang = ((state as any).language || 'en') as LangCode;
  const T = (key: Parameters<typeof t>[1]) => t(lang, key);
  const A = arHelper(lang);
  const N = numHelper(lang);

  const mLabel = (id: string) => { const m = MOODS_BASE.find(x => x.id === id); return m ? A(m.labelAr, m.labelEn) : id; };
  const eLabel = (id: string) => { const e = ENTRY_TYPES_BASE.find(x => x.id === id); return e ? A(e.labelAr, e.labelEn) : id; };

  const [view, setView]         = useState<View>('list');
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
  const journalMode: 'diary' | 'todo' = 'diary';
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

  // Attach photos: downscale each pick to a compact JPEG data URL (keeps saved
  // state small enough for localStorage) and append to the entry.
  const addImages = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const MAX = 1280, QUALITY = 0.7;
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, 6)) {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          const fr = new FileReader();
          fr.onload = () => { img.onload = () => {
            let { width, height } = img;
            if (width > height && width > MAX) { height = Math.round(height * MAX / width); width = MAX; }
            else if (height > MAX) { width = Math.round(width * MAX / height); height = MAX; }
            const c = document.createElement('canvas'); c.width = width; c.height = height;
            const ctx = c.getContext('2d'); if (!ctx) return reject(new Error('no ctx'));
            ctx.drawImage(img, 0, 0, width, height);
            resolve(c.toDataURL('image/jpeg', QUALITY));
          }; img.onerror = reject; img.src = fr.result as string; };
          fr.onerror = reject; fr.readAsDataURL(f);
        });
        out.push(dataUrl);
      } catch {}
    }
    if (out.length) setEditing(p => p ? ({ ...p, images: [...((p as any).images || []), ...out] } as any) : p);
  };
  const removeImage = (i: number) =>
    setEditing(p => p ? ({ ...p, images: ((p as any).images || []).filter((_: string, idx: number) => idx !== i) } as any) : p);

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
  const isBgUnlocked = (_id: string) => true;
  // Collapsible diary stats panel (greeting stays; stats + streak chain drop down).
  const [statsOpen, setStatsOpen] = useState(() => {
    try { return localStorage.getItem('journal_stats_open') !== '0'; } catch { return true; }
  });
  const toggleStats = () => setStatsOpen(v => {
    try { localStorage.setItem('journal_stats_open', v ? '0' : '1'); } catch {}
    return !v;
  });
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
  const streak = calcStreak(entries);

  const todayPrompt = PROMPTS[new Date().getDate() % PROMPTS.length];

  // Keep the body textarea sized to its content (open, typing, bullets, font change)
  // so the current line is always visible while writing.
  useEffect(() => { if (view === 'write') { const t = setTimeout(growBody, 0); return () => clearTimeout(t); } }, [view, editing?.body, editing?.font]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-save ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!editing) return;
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => {
      if (editing.body.trim() || editing.voiceNoteId != null) saveEntry(editing, true);
    }, 2500);
    return () => clearTimeout(autoSaveRef.current);
  }, [editing?.body, editing?.title, editing?.mood, editing?.voiceNoteId]);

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
    if (!silent) { playCoinSound(); back(); }
  };

  const deleteEntry = (id: number) => {
    const entry = entries.find(x => x.id === id);
    if (entry?.voiceNoteId != null) deleteAudio(entry.voiceNoteId).catch(() => {});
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
      if (editing && (!!editing.body.trim() || editing.voiceNoteId != null)) saveEntry(editing, true);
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
    if (id != null) deleteAudio(id).catch(() => {});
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
          setEditing(p => p ? { ...p, voiceNoteId: id, voiceDurationSec: durSec } : p);
          if (oldId != null) deleteAudio(oldId).catch(() => {});
          setShowVoiceRecorder(false);
        } catch {
          // VoiceRecorderModal shows its own error; just close
          setShowVoiceRecorder(false);
        }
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
    const canSave = !!editing.body.trim() || editing.voiceNoteId != null;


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
          {(((editing as any).images as string[] | undefined)?.length) ? (
            <div className="grid grid-cols-3 gap-2">
              {((editing as any).images as string[]).map((src, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden aspect-square" style={{ border: `1px solid ${tk.chipBorder}` }}>
                  <img src={src} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover"/>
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
            {(((editing as any).images as string[] | undefined)?.length) ? (
              <div className="grid grid-cols-2 gap-2 pb-4">
                {((editing as any).images as string[]).map((src, i) => (
                  <img key={i} src={src} alt="" loading="lazy" decoding="async" className="w-full rounded-xl" style={{ border: `1px solid ${tk.chipBorder}` }}/>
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
      const ymd   = d.toISOString().slice(0, 10);
      const count = entries.filter(e => e.createdAt.slice(0, 10) === ymd).length;
      const mood  = entries.find(e => e.createdAt.slice(0, 10) === ymd)?.mood;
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
  const nowHour = new Date().getHours();
  const timeEmoji = nowHour < 5 ? '🌌' : nowHour < 12 ? '☀️' : nowHour < 17 ? '🌤️' : nowHour < 20 ? '🌇' : '🌙';
  const todayYmd = new Date().toISOString().slice(0, 10);
  const wroteToday = entries.some(e => e.createdAt.slice(0, 10) === todayYmd);
  const hookLine = wroteToday
    ? A(`✅ صفحة اليوم جاهزة${streak > 1 ? ` — سلسلة ${streak} أيام!` : ''}`, `✅ Today's page is done${streak > 1 ? ` — ${streak}-day streak!` : '. Nice.'}`)
    : streak > 0
      ? A(`🔥 لا تكسر سلسلة الـ ${streak} يوم — اكتب اليوم`, `🔥 Don't break your ${streak}-day streak — write today`)
      : entries.length === 0
        ? A('ابدأ قصتك بجملة واحدة فقط ✍️', 'Your story starts with just one sentence ✍️')
        : A('كل يوم صفحة جديدة. اكتب اليوم.', 'Every day is a new page — write today.');

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ymd = d.toISOString().slice(0, 10);
    return { ymd, has: entries.some(e => e.createdAt.slice(0, 10) === ymd), isToday: i === 6, dow: fmtDate(lang, d, { weekday: 'narrow' }) };
  });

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
            {journalMode === 'diary' && (
              <button onClick={() => { if (showSearch) { setSearchOpen(false); setSearch(''); } else { setSearchOpen(true); } }} aria-label={A('البحث في التدوينات','Search entries')}
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0 backdrop-blur-sm"
                style={{ background: hdrTk.chipBg, border: `1px solid ${hdrTk.chipBorder}` }}>
                <Icon name="search" sz={16} col={hdrTk.ink}/>
              </button>
            )}
          </div>
        </div>


        {/* ── MY DIARY mode ── */}
        {journalMode === 'diary' && (<>
        {/* Greeting + Stats + "don't break the chain" — floating glass panel */}
        <div className="mx-3 mb-2 rounded-2xl overflow-hidden flex-shrink-0 backdrop-blur-md"
          style={{ background: listTk.chipBg, border: `1px solid ${listTk.chipBorder}` }}>

          <button onClick={toggleStats} aria-expanded={statsOpen}
            aria-label={A('عرض إحصاءات اليوميات','Show diary stats')}
            className="w-full px-4 pt-3 pb-2.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-80">
            <span className="text-base flex-shrink-0">{timeEmoji}</span>
            <div className="flex-1 min-w-0">
              <span className="block text-[12px] font-black uppercase tracking-[0.14em]" style={{ color: '#8B5CF6' }}>
                📊 {statsOpen ? A('إحصاءاتك','Your Stats') : A('اضغط لعرض الإحصاءات','Tap to see your stats')}
              </span>
              <span className="block text-[12px] font-bold leading-snug mt-0.5" style={{ color: listTk.ink }}>{hookLine}</span>
            </div>
            {/* Animated chevron badge — bounces + glows while collapsed to signal
                "press to expand for details". Settles once open. */}
            <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center"
              style={{ background: statsOpen ? 'transparent' : 'rgba(139,92,246,0.16)',
                       animation: statsOpen ? undefined : 'jStatsHint 1.5s ease-in-out infinite' }}>
              <span className="text-[12px] transition-transform duration-300"
                style={{ color: statsOpen ? listTk.inkSub : '#8B5CF6', transform: statsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▼</span>
            </span>
          </button>

          {/* Collapsible: stats + streak chain drop down under the greeting */}
          <div style={{ display: 'grid', gridTemplateRows: statsOpen ? '1fr' : '0fr',
                        transition: 'grid-template-rows 0.32s cubic-bezier(0.4,0,0.2,1)' }}>
          <div style={{ overflow: 'hidden', minHeight: 0 }}>

          <div className="h-px" style={{ background: listTk.borderCol }}/>

          {/* Stats row */}
          <div className="flex items-center px-2">
            {[
              { val: N(entries.length), label: A('تدوينات','Entries'), col: '#8B5CF6', action: () => setView('insights'), flame: false },
              { val: A(`${N(streak)} يوم`, `${streak}d`), label: A('السلسلة','Streak'), col: '#E24B4A', action: () => setView('insights'), flame: streak >= 3 },
              { val: N(entries.reduce((s,e)=>s+e.wordCount,0) >= 1000
                  ? `${(entries.reduce((s,e)=>s+e.wordCount,0)/1000).toFixed(1)}${A('ألف','k')}`
                  : String(entries.reduce((s,e)=>s+e.wordCount,0))), label: A('كلمات','Words'), col: '#1D9E75', action: null, flame: false },
              { val: N(entries.filter(e=>e.isFavorite).length), label: A('محفوظة','Saved'), col: '#FAC775', action: null, flame: false },
            ].map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 && <div className="w-px h-7 flex-shrink-0" style={{ background: listTk.borderCol }}/>}
                <button
                  className="flex-1 min-w-0 text-center py-2.5 cursor-pointer active:opacity-70 rounded-lg transition-all"
                  onClick={() => s.action?.()}>
                  <div className="font-black text-sm leading-none truncate" style={{ color: s.col, animation: s.flame ? 'jFlamePulse 1.8s ease-in-out infinite' : undefined }}>{s.val}</div>
                  <div className="text-[12px] mt-1 uppercase tracking-wide flex items-center justify-center gap-1" style={{ color: listTk.inkSub }}>
                    {s.label}
                    {s.action && <span style={{ opacity: 0.5 }}>›</span>}
                  </div>
                </button>
              </React.Fragment>
            ))}
          </div>

          <div className="h-px" style={{ background: listTk.borderCol }}/>

          {/* Don't-break-the-chain — last 7 days */}
          <div className="flex items-center justify-center gap-2.5 px-4 py-2.5">
            {last7.map((d) => (
              <div key={d.ymd} className="flex flex-col items-center gap-1">
                <span className="text-[12px] font-bold" style={{ color: listTk.inkSub, opacity: d.isToday ? 1 : 0.5 }}>{d.dow}</span>
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[12px]"
                  style={{
                    background: d.has ? '#1D9E75' : 'transparent',
                    border: `1.5px solid ${d.has ? '#1D9E75' : listTk.borderCol}`,
                    boxShadow: d.has ? '0 0 8px rgba(29,158,117,0.6)' : 'none',
                    outline: d.isToday ? `2px solid ${d.has ? '#1D9E75' : '#FAC775'}` : 'none',
                    outlineOffset: 2,
                  }}>
                  {d.has && <span style={{ color: '#fff' }}>✓</span>}
                </div>
              </div>
            ))}
          </div>

          </div>{/* /overflow */}
          </div>{/* /collapsible grid */}
        </div>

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
              <div className="flex flex-col items-center justify-center pt-16 text-center gap-3">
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

        {/* Green FAB */}
        <button
          onClick={() => setShowFabMenu(v => !v)}
          aria-label={A('تدوينة جديدة','New journal entry')}
          className="absolute bottom-5 right-5 z-30 w-16 h-16 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          style={{ background: '#059B52', boxShadow: '0 10px 34px rgba(5,155,82,0.6)' }}>
          <span className="absolute inset-0 rounded-full bg-[#059B52] animate-ping opacity-60"/>
          <span className="absolute inset-0 rounded-full bg-[#059B52] animate-pulse"/>
          <span className="relative text-white font-black leading-none" style={{ fontSize: 34, marginTop: -2 }}>+</span>
        </button>
        </>)}
      </div>

      <style>{`
        @keyframes jFadeDown   { 0%{opacity:0; transform:translateY(-10px)} 100%{opacity:1; transform:translateY(0)} }
        @keyframes jFadeUp     { 0%{opacity:0; transform:translateY(14px)} 100%{opacity:1; transform:translateY(0)} }
        @keyframes jPopIn      { 0%{opacity:0; transform:scale(0.6)} 100%{opacity:1; transform:scale(1)} }
        @keyframes jStarPop    { 0%{transform:scale(1) rotate(0deg)} 35%{transform:scale(1.6) rotate(-18deg)} 65%{transform:scale(0.9) rotate(10deg)} 100%{transform:scale(1) rotate(0deg)} }
        @keyframes jFlamePulse { 0%,100%{ filter:drop-shadow(0 0 0px rgba(226,75,74,0)) } 50%{ filter:drop-shadow(0 0 6px rgba(226,75,74,0.9)) } }
        @keyframes jFloatY     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        /* Attention pulse so users discover the To Do List tab */
        @keyframes todoAttract { 0%,100%{ box-shadow:0 0 0 0 rgba(139,92,246,0.0); transform:scale(1) } 50%{ box-shadow:0 0 0 4px rgba(139,92,246,0.45); transform:scale(1.05) } }
        /* "Tap to expand stats" hint — the chevron badge bounces + glows */
        @keyframes jStatsHint  { 0%,100%{ transform:translateY(0); box-shadow:0 0 0 0 rgba(139,92,246,0.0) } 50%{ transform:translateY(3px); box-shadow:0 0 0 4px rgba(139,92,246,0.35) } }
      `}</style>
    </div>
  );
};

export default JournalTab;
