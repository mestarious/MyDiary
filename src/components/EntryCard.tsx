import React, { useState } from 'react';
import type { JournalEntry } from '../types';
import { L, FONTS, MOODS, ENTRY_TYPES, fmtSm } from './journalData';

// ── EntryCard ────────────────────────────────────────────────────────────
export const EntryCard: React.FC<{
  entry: JournalEntry;
  index?:      number;
  onRead:      () => void;
  onEdit:      () => void;
  onToggleFav: () => void;
  light?:      boolean;
}> = ({ entry, index = 0, onRead, onEdit, onToggleFav, light }) => {
  const ink = light ? '#111827' : '#ffffff';
  const inkA = (a: number) => light ? `rgba(17,24,39,${a + 0.2})` : `rgba(255,255,255,${a})`;
  const mood    = MOODS.find(m => m.id === entry.mood);
  const type    = ENTRY_TYPES.find(t => t.id === (entry as any).entryType);
  const preview = entry.body.replace(/\n/g,' ').trim().slice(0, 110) || (entry.voiceNoteId != null ? '🎙️ Voice note' : '');
  const accentCol = mood?.color || type?.color || '#8B5CF6';
  // Preview the card in the SAME font the entry was written in, so the diary list
  // reflects each note's chosen handwriting/serif rather than a uniform default.
  const entryFont = FONTS.find(f => f.id === (entry as any).font)?.css;
  const [justFav, setJustFav] = useState(false);

  return (
    <div className="relative rounded-2xl overflow-hidden active:scale-[0.99] transition-all cursor-pointer" onClick={onRead}
      style={{ background: light ? '#f5f5f8' : '#111114', border: `1px solid ${light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}` }}>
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
              {entry.voiceNoteId != null && <span className="text-xs">🎙️</span>}
              {entry.isDraft && <span className="text-[12px] font-black text-[#FAC775] bg-[#FAC775]/10 px-1.5 py-0.5 rounded">{L('DRAFT', 'مسودة')}</span>}
            </div>
            {entry.title
              ? <div className="font-black text-sm leading-tight truncate" style={{ fontFamily: entryFont, color: ink }}>{entry.title}</div>
              : <div className="text-xs leading-relaxed line-clamp-2" style={{ fontFamily: entryFont, color: inkA(0.5) }}>{preview}</div>
            }
            {entry.title && preview && (
              <div className="text-[12px] mt-1 leading-relaxed line-clamp-2" style={{ fontFamily: entryFont, color: inkA(0.45) }}>{preview}</div>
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
            <span key={tag} className="text-[12px] font-bold" style={{ color: inkA(0.35) }}>#{tag}</span>
          ))}
          <span className="text-[12px] ml-auto" style={{ color: inkA(0.3) }}>{fmtSm(entry.createdAt)} · {entry.wordCount}w</span>
        </div>
      </div>
    </div>
  );
};
