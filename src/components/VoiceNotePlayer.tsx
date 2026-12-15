import React, { useEffect, useRef, useState } from 'react';
import { getAudioUrl } from '../utils/audioStorage';
import { L } from './journalData';

/** Loads a saved voice note from IndexedDB and plays it. Object URL is
 * revoked on unmount / id change — same lifecycle discipline as SavedQuotes'
 * video viewer. */
export const VoiceNotePlayer: React.FC<{ id: number }> = ({ id }) => {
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
