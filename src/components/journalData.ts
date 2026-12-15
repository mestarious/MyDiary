import { fmtDate, uiLang } from '../i18n';

// Module-level lists follow the current UI language through getters.
export const L = (en: string, ar: string) => (uiLang() === 'ar' ? ar : en);

// ── 20 Curated Fonts ──────────────────────────────────────────────────────
export const FONTS = [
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
export const JOURNAL_BGS = [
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
export function bgInk(dark: boolean) {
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
export const MOODS_BASE = [
  { id: 'amazing',  emoji: '🔥',  labelEn: 'On Fire', labelAr: 'مشتعل', color: '#1D9E75', bg: 'rgba(29,158,117,0.12)'  },
  { id: 'good',     emoji: '✨',  labelEn: 'Good',    labelAr: 'جيد',   color: '#3B82F6', bg: 'rgba(59,130,246,0.12)'  },
  { id: 'okay',     emoji: '🌊',  labelEn: 'Steady',  labelAr: 'مستقر', color: '#FAC775', bg: 'rgba(250,199,117,0.12)' },
  { id: 'bad',      emoji: '🌧️', labelEn: 'Rough',   labelAr: 'صعب',   color: '#E24B4A', bg: 'rgba(226,75,74,0.12)'  },
  { id: 'terrible', emoji: '🌑',  labelEn: 'Dark',    labelAr: 'مظلم',  color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
];
export const MOODS = MOODS_BASE.map(m => ({ ...m, get label() { return L(m.labelEn, m.labelAr); } }));

// ── Entry types ──────────────────────────────────────────────────────────
export const ENTRY_TYPES_BASE = [
  { id: 'reflection', emoji: '🪞', labelEn: 'Reflection',  labelAr: 'تأمل',    color: '#8B5CF6' },
  { id: 'gratitude',  emoji: '🙏', labelEn: 'Gratitude',   labelAr: 'امتنان',  color: '#1D9E75' },
  { id: 'win',        emoji: '🏆', labelEn: 'Win Log',     labelAr: 'سجل فوز', color: '#FAC775' },
  { id: 'lesson',     emoji: '📚', labelEn: 'Lesson',      labelAr: 'درس',     color: '#3B82F6' },
  { id: 'raw',        emoji: '⚡', labelEn: 'Raw Thought', labelAr: 'فكرة خام',color: '#E24B4A' },
];
export const ENTRY_TYPES = ENTRY_TYPES_BASE.map(e => ({ ...e, get label() { return L(e.labelEn, e.labelAr); } }));

// ── FAB entry-type menu ───────────────────────────────────────────────────
export const FAB_ENTRIES = [
  { type: 'reflection', emoji: '📔', get label() { return L('My Diary', 'يومياتي'); },     get desc() { return L('Reflect on your day & thoughts', 'تأمّل يومك وأفكارك'); }, color: '#8B5CF6', withPrompt: false },
  { type: 'raw',        emoji: '📝', get label() { return L('Quick Note', 'ملاحظة سريعة'); }, get desc() { return L('Capture a thought instantly', 'دوّن فكرة فورًا'); },      color: '#3B82F6', withPrompt: false },
];

// ── Animated journal entry templates ─────────────────────────────────────
export const TODAY_STR = () => fmtDate(uiLang(), new Date(), { month: 'long', day: 'numeric', year: 'numeric' });
export const JOURNAL_TEMPLATES = [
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
export const BULLET_EMOJIS = ['👉','🌸','💕','✨','🦋','💫','🎀','💎','🌟','🍀','🌺','⭐','🌙','🔥','💜'];

// ── Ambient focus sounds ──────────────────────────────────────────────────
export const FOCUS_SOUNDS = [
  { id: 'raining',         get label() { return L("Rain", "مطر"); },            emoji: '🌧️' },
  { id: 'morning_park',    get label() { return L("Forest", "غابة"); },          emoji: '🌳' },
  { id: 'sunrise_hush',    get label() { return L("Sunrise Hush", "هدوء الشروق"); },    emoji: '🌄' },
  { id: 'weight_of_truth', get label() { return L("Weight of Truth", "ثقل الحقيقة"); }, emoji: '⚖️' },
  { id: 'truth_2am',       get label() { return L("2 AM Truth", "صدق آخر الليل"); },      emoji: '🌙' },
  { id: 'the_room',        get label() { return L("The Room You're In", "الغرفة التي أنت فيها"); }, emoji: '🚪' },
  { id: 'quiet_power',     get label() { return L("5 AM Quiet Power", "هدوء الفجر"); },   emoji: '💪' },
];

// ── Daily prompts ────────────────────────────────────────────────────────
export const PROMPTS = [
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
export function wc(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
export function fmt(iso: string) {
  return fmtDate(uiLang(), iso, { month: 'short', day: 'numeric', year: 'numeric' });
}
export function fmtSm(iso: string) {
  return fmtDate(uiLang(), iso, { weekday: 'short', month: 'short', day: 'numeric' });
}
export function fmtElapsed(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
