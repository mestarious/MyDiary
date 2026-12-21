import React, { useState, useRef, useEffect } from 'react';
import { uiLang, numHelper } from '../i18n';

interface Props {
  isOpen:   boolean;
  title?:   string;
  maxSecs?: number;
  onClose:  () => void;
  /** Resolves false when the note couldn't be saved; the recorder then stays open so nothing is lost. */
  onAttach: (blob: Blob, durationSec: number) => Promise<boolean>;
}

const REC_MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];

function fmtElapsed(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export const VoiceRecorderModal: React.FC<Props> = ({ isOpen, title, maxSecs = 120, onClose, onAttach }) => {
  const ar = uiLang() === 'ar';
  const A = <T,>(a: T, e: T) => (ar ? a : e);
  const N = numHelper(ar ? 'ar' : 'en');
  const [recState, setRecState]     = useState<'idle' | 'recording' | 'preview' | 'error'>('idle');
  const [recError, setRecError]     = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef        = useRef<MediaStream | null>(null);
  const chunksRef        = useRef<Blob[]>([]);
  const previewBlobRef   = useRef<Blob | null>(null);
  const previewUrlRef    = useRef<string | null>(null);
  const recTimerRef      = useRef<any>(null);
  const recordingSessionRef = useRef(0);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const stopAllTracks = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  };

  const cancelRecording = () => {
    recordingSessionRef.current++;
    clearInterval(recTimerRef.current);
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recorder) {
      recorder.onstop = null;
      recorder.ondataavailable = null;
      if (recorder.state !== 'inactive') { try { recorder.stop(); } catch {} }
    }
    stopAllTracks();
  };

  const reset = () => {
    cancelRecording();
    if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
    previewBlobRef.current = null;
    setPreviewUrl(null);
    setRecState('idle');
    setRecError('');
    setElapsedSec(0);
  };

  // Release mic and URL on unmount
  useEffect(() => () => {
    cancelRecording();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  // Reset when modal is closed externally
  useEffect(() => {
    if (!isOpen) reset();
  }, [isOpen]);

  const startRecording = async () => {
    const session = ++recordingSessionRef.current;
    setRecError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session !== recordingSessionRef.current || !isOpenRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = REC_MIME_CANDIDATES.find(m => (window as any).MediaRecorder?.isTypeSupported?.(m)) || '';
      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      mr.ondataavailable = e => { if (session === recordingSessionRef.current && e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        if (session !== recordingSessionRef.current || !isOpenRef.current) return;
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || mimeType || 'audio/webm' });
        previewBlobRef.current = blob;
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        setRecState('preview');
        stopAllTracks();
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecState('recording');
      setElapsedSec(0);
      recTimerRef.current = setInterval(() => {
        setElapsedSec(s => {
          if (s + 1 >= maxSecs) { stopRecording(); return maxSecs; }
          return s + 1;
        });
      }, 1000);
    } catch (err: any) {
      if (session !== recordingSessionRef.current || !isOpenRef.current) return;
      cancelRecording();
      const denied = err?.name === 'NotAllowedError' || err?.name === 'SecurityError';
      setRecError(denied
        ? A('تم رفض الوصول إلى الميكروفون. فعّله من إعدادات أندرويد ← التطبيقات ← My Diary 360 ← الأذونات.', 'Microphone access denied. Enable it in Android Settings → Apps → My Diary 360 → Permissions.')
        : A('تعذّر بدء التسجيل. حاول مرة أخرى.', 'Could not start recording. Please try again.'));
      setRecState('error');
    }
  };

  const stopRecording = () => {
    clearInterval(recTimerRef.current);
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };

  const discardAndReRecord = () => {
    if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
    previewBlobRef.current = null;
    setPreviewUrl(null);
    setRecState('idle');
    setElapsedSec(0);
  };

  const [saving, setSaving] = useState(false);
  const handleAttach = async () => {
    const blob = previewBlobRef.current;
    if (!blob || saving) return;
    setRecError(''); setSaving(true);
    const ok = await onAttach(blob, elapsedSec).catch(() => false);
    setSaving(false);
    if (!ok) setRecError(A('تعذّر حفظ الملاحظة الصوتية. قد تكون مساحة التخزين ممتلئة. حاول مرة أخرى.', "Couldn't save the voice note. Storage may be full. Please try again."));
  };

  const handleClose = () => {
    if (recState === 'recording') return; // don't close mid-recording
    reset();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={() => { if (recState !== 'recording') handleClose(); }}>
      <div className="w-full max-w-[500px] rounded-3xl p-5 pb-6 bg-[#0d0d0d] border border-white/10"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full bg-white/20"/></div>
        <div className="text-xs font-black uppercase tracking-widest mb-4 text-white/50">🎙️ {title || A('تسجيل صوتي', 'Voice Recording')}</div>

        {(recState === 'error' || (recState === 'preview' && recError)) && (
          <div className="mb-4 px-3 py-2.5 rounded-xl text-[12px] font-bold bg-[#E24B4A]/10 text-[#E24B4A] border border-[#E24B4A]/20">
            {recError}
          </div>
        )}

        {(recState === 'idle' || recState === 'error') && (
          <button onClick={startRecording}
            className="w-full py-8 rounded-2xl flex flex-col items-center gap-2 cursor-pointer active:scale-[0.97] bg-[#8B5CF6]/10 border border-[#8B5CF6]/30">
            <span className="text-3xl">🎙️</span>
            <span className="font-black text-sm text-[#8B5CF6]">{A('اضغط للتسجيل', 'Tap to Record')}</span>
            <span className="text-[12px] text-white/30">{A(`الحد الأقصى ${N(Math.floor(maxSecs / 60))} د${maxSecs % 60 > 0 ? ` ${N(maxSecs % 60)} ث` : ''}`, `Max ${Math.floor(maxSecs / 60)} min ${maxSecs % 60 > 0 ? `${maxSecs % 60}s` : ''}`)}</span>
          </button>
        )}

        {recState === 'recording' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-4 h-4 rounded-full bg-[#E24B4A] animate-pulse"/>
            <div className="text-3xl font-black tabular-nums text-white">{fmtElapsed(elapsedSec)}</div>
            <button onClick={stopRecording}
              className="px-6 py-3 rounded-2xl font-black text-sm cursor-pointer active:scale-95 bg-[#E24B4A] text-white">
              ⏹ {A('إيقاف', 'Stop')}
            </button>
          </div>
        )}

        {recState === 'preview' && previewUrl && (
          <div className="flex flex-col gap-3 py-2">
            <audio key={previewUrl} src={previewUrl} controls className="w-full"/>
            <div className="text-[12px] text-center text-white/40">{A(`سُجّل ${N(fmtElapsed(elapsedSec))}`, `${fmtElapsed(elapsedSec)} recorded`)}</div>
            <div className="flex gap-2">
              <button onClick={discardAndReRecord}
                className="flex-1 py-3 rounded-2xl font-black text-xs cursor-pointer active:scale-95 bg-white/6 border border-white/10 text-white/60">
                🔁 {A('إعادة التسجيل', 'Re-record')}
              </button>
              <button onClick={handleAttach}
                className="flex-1 py-3 rounded-2xl font-black text-xs cursor-pointer active:scale-95 bg-[#8B5CF6] text-white">
                ✓ {A('استخدم هذا', 'Use this')}
              </button>
            </div>
          </div>
        )}

        <button onClick={handleClose}
          className="w-full mt-4 py-3 rounded-2xl bg-white/6 border border-white/10 text-white/60 font-black text-xs cursor-pointer active:scale-[0.98]">
          {A('إلغاء', 'Cancel')}
        </button>
      </div>
    </div>
  );
};
