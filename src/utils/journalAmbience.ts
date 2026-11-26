/**
 * Journal scene ambience — matches each animated journal background with a
 * fitting soundscape. 100% offline:
 *   - 'rain' / 'birds' / 'storm' reuse the bundled recordings in /sounds
 *   - 'crickets', 'fire', 'wind', 'ocean', 'dream' are synthesized live with
 *     Web Audio (no files needed, tiny CPU cost)
 *
 * One ambience plays at a time; startJournalAmbience() swaps atomically and
 * stopJournalAmbience() tears everything down (timers, loops, file audio).
 */
import { isSoundEnabled } from './audio';

export type AmbienceKind =
  | 'rain' | 'birds' | 'storm'
  | 'crickets' | 'fire' | 'wind' | 'ocean' | 'dream';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let stoppables: { stop: () => void }[] = [];   // long-lived sources/oscillators
let timers: any[] = [];
let fileAudio: HTMLAudioElement | null = null;
let current: AmbienceKind | null = null;
let resumeHooked = false;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = (window.AudioContext || (window as any).webkitAudioContext);
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      // Autoplay policies need a user gesture — resume on the next tap.
      if (!resumeHooked) {
        resumeHooked = true;
        const onTap = () => { try { ctx?.resume(); } catch {} };
        document.addEventListener('touchstart', onTap, { once: true, passive: true });
        document.addEventListener('click', onTap, { once: true });
      }
    }
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.destination);
    }
    return ctx;
  } catch { return null; }
}

// ── Shared building blocks ────────────────────────────────────────────────
function makeNoiseBuffer(c: AudioContext, seconds = 2, brown = true): AudioBuffer {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else d[i] = w;
  }
  return buf;
}

/** Looping filtered-noise bed. Returns the gain node feeding master. */
function noiseBed(c: AudioContext, opts: { brown?: boolean; lp: number; gain: number }): GainNode {
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, 2.5, opts.brown ?? true);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = opts.lp;
  const g = c.createGain();
  g.gain.value = opts.gain;
  src.connect(lp); lp.connect(g); g.connect(master!);
  src.start();
  stoppables.push({ stop: () => { try { src.stop(); } catch {} } });
  return g;
}

/** Slow LFO wired to an AudioParam (e.g. gain or filter cutoff). */
function lfo(c: AudioContext, hz: number, depth: number, target: AudioParam): void {
  const o = c.createOscillator();
  o.type = 'sine'; o.frequency.value = hz;
  const g = c.createGain(); g.gain.value = depth;
  o.connect(g); g.connect(target);
  o.start();
  stoppables.push({ stop: () => { try { o.stop(); } catch {} } });
}

function playFile(file: string, volume: number): void {
  try {
    fileAudio = new Audio(file);
    fileAudio.loop = true;
    fileAudio.volume = volume;
    fileAudio.play().catch(() => {});
  } catch {}
}

// ── Scene synths ──────────────────────────────────────────────────────────
function startCrickets(c: AudioContext): void {
  // Two "crickets" at different pitches/rhythms → a believable night chorus.
  const cricket = (freq: number, gapMs: number, vol: number) => {
    const chirp = () => {
      const t0 = c.currentTime + 0.02;
      for (let p = 0; p < 4; p++) {           // 4 rapid pulses per chirp
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        const s = t0 + p * 0.055;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(vol, s + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.038);
        osc.connect(g); g.connect(master!);
        osc.start(s); osc.stop(s + 0.06);
      }
    };
    chirp();
    timers.push(setInterval(chirp, gapMs));
  };
  cricket(4300, 860, 0.045);
  cricket(3750, 1240, 0.030);
}

function startFire(c: AudioContext): void {
  // Warm low rumble bed + random crackle pops.
  noiseBed(c, { brown: true, lp: 260, gain: 0.10 });
  const white = makeNoiseBuffer(c, 1, false);
  const pop = () => {
    const src = c.createBufferSource(); src.buffer = white;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400 + Math.random() * 2400;
    bp.Q.value = 1.5;
    const g = c.createGain();
    const t0 = c.currentTime;
    const vol = 0.04 + Math.random() * 0.09;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03 + Math.random() * 0.05);
    src.connect(bp); bp.connect(g); g.connect(master!);
    src.start(t0); src.stop(t0 + 0.12);
    timers.push(setTimeout(pop, 60 + Math.random() * 320));
  };
  pop();
}

function startWind(c: AudioContext): void {
  const g = noiseBed(c, { brown: true, lp: 420, gain: 0.07 });
  lfo(c, 0.13, 0.05, g.gain);                 // slow gusts
  lfo(c, 0.31, 0.02, g.gain);                 // small flutter on top
}

function startOcean(c: AudioContext): void {
  const g = noiseBed(c, { brown: true, lp: 520, gain: 0.09 });
  lfo(c, 0.07, 0.08, g.gain);                 // long wave swells
  lfo(c, 0.19, 0.025, g.gain);
}

function startDream(c: AudioContext): void {
  // Soft detuned pad — aurora / glitter / pastel scenes.
  [196.0, 294.7, 392.4].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.value = f + (i === 1 ? 0.7 : 0);
    const g = c.createGain(); g.gain.value = 0.016;
    o.connect(g); g.connect(master!);
    lfo(c, 0.09 + i * 0.04, 0.008, g.gain);   // slow breathing shimmer
    o.start();
    stoppables.push({ stop: () => { try { o.stop(); } catch {} } });
  });
}

function startThunder(c: AudioContext): void {
  const brown = makeNoiseBuffer(c, 3, true);
  const rumble = () => {
    const src = c.createBufferSource(); src.buffer = brown;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 110;
    const g = c.createGain();
    const t0 = c.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2 + Math.random() * 1.2);
    src.connect(lp); lp.connect(g); g.connect(master!);
    src.start(t0); src.stop(t0 + 4);
    timers.push(setTimeout(rumble, 9000 + Math.random() * 12000));
  };
  timers.push(setTimeout(rumble, 3500 + Math.random() * 5000));
}

// ── Public API ────────────────────────────────────────────────────────────
export function startJournalAmbience(kind: AmbienceKind): void {
  if (current === kind) return;
  stopJournalAmbience();
  if (!isSoundEnabled()) return;

  // File-backed scenes work without Web Audio; synth scenes need the context.
  if (kind === 'rain')  { current = kind; playFile('/sounds/raining.m4a', 0.45); return; }
  if (kind === 'birds') { current = kind; playFile('/sounds/morning_park.mp3', 0.32); return; }

  const c = ensureCtx();
  if (kind === 'storm') {
    current = kind;
    playFile('/sounds/raining.m4a', 0.5);
    if (c) startThunder(c);
    return;
  }
  if (!c) return;
  current = kind;
  switch (kind) {
    case 'crickets': startCrickets(c); break;
    case 'fire':     startFire(c);     break;
    case 'wind':     startWind(c);     break;
    case 'ocean':    startOcean(c);    break;
    case 'dream':    startDream(c);    break;
  }
}

export function stopJournalAmbience(): void {
  timers.forEach(t => { clearInterval(t); clearTimeout(t); });
  timers = [];
  stoppables.forEach(s => { try { s.stop(); } catch {} });
  stoppables = [];
  if (fileAudio) { try { fileAudio.pause(); fileAudio.currentTime = 0; } catch {} fileAudio = null; }
  // Drop the master bus so any straggler one-shot nodes go silent immediately.
  if (master) { try { master.disconnect(); } catch {} master = null; }
  current = null;
}
