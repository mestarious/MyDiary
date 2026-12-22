import React, { useState, useEffect } from 'react';
import { ACCENT, palette } from '../theme';
import { pinWaitMs, waitText } from '../security';

interface Props {
  mode: 'set' | 'change' | 'lock';
  dark: boolean;
  verify?: (pin: string) => Promise<boolean>;
  onForgot?: () => void;
  onSuccess: (newPin?: string) => void;
  onCancel?: () => void;
}

const PAD = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

export const PinModal: React.FC<Props> = ({ mode, dark, verify, onSuccess, onCancel, onForgot }) => {
  const [step, setStep]       = useState<'verify' | 'enter' | 'confirm'>(
    mode === 'change' ? 'verify' : mode === 'lock' ? 'verify' : 'enter'
  );
  const [input, setInput]     = useState('');
  const [first, setFirst]     = useState('');
  const [error, setError]     = useState('');
  const [shake, setShake]     = useState(false);

  const p       = palette(dark);
  const bg      = p.bg;
  const ink     = p.ink;
  const sub     = p.sub;
  const dotFill = ACCENT;
  const accent  = ACCENT;
  const keyBg   = p.card;
  const keyInk  = p.ink;

  useEffect(() => { setInput(''); setError(''); }, [step]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  function handleKey(k: string) {
    if (k === '⌫') { setInput(p => p.slice(0, -1)); setError(''); return; }
    if (input.length >= 4) return;
    if (step === 'verify' && pinWaitMs() > 0) { setError(waitText(pinWaitMs())); triggerShake(); return; }
    const next = input + k;
    setInput(next);
    if (next.length < 4) return;

    setTimeout(async () => {
      if (step === 'verify') {
        if (verify && await verify(next)) {
          if (mode === 'lock') { onSuccess(); return; }
          setStep('enter');
        } else {
          setError(pinWaitMs() > 0 ? waitText(pinWaitMs()) : 'Wrong PIN. Try again.');
          triggerShake();
          setInput('');
        }
      } else if (step === 'enter') {
        setFirst(next);
        setStep('confirm');
      } else if (step === 'confirm') {
        if (next === first) {
          onSuccess(next);
        } else {
          setError("PINs don't match. Try again.");
          triggerShake();
          setFirst('');
          setStep('enter');
        }
      }
    }, 120);
  }

  const titles: Record<string, string> = {
    verify:  mode === 'lock' ? 'Enter your PIN' : 'Enter current PIN',
    enter:   mode === 'set'  ? 'Set a new PIN'  : 'Enter new PIN',
    confirm: 'Confirm PIN',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: bg, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'safe center', overflowY: 'auto',
      padding: 'calc(24px + env(safe-area-inset-top)) calc(24px + env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) calc(24px + env(safe-area-inset-left))',
    }}>
      {onCancel && mode !== 'lock' && (
        <button onClick={onCancel} style={{
          position: 'absolute', top: 'calc(20px + env(safe-area-inset-top))', left: 'calc(20px + env(safe-area-inset-left))',
          background: 'none', border: 'none', color: accent, fontSize: 15, cursor: 'pointer', fontWeight: 600,
        }}>Cancel</button>
      )}

      <div style={{ fontSize: 15, fontWeight: 600, color: sub, marginBottom: 8 }}>{titles[step]}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: ink, marginBottom: 32 }}>
        {mode === 'lock' ? '📔' : step === 'verify' ? '🔐' : step === 'enter' ? '🔒' : '✅'}
      </div>

      {/* Dot indicators */}
      <div style={{
        display: 'flex', gap: 16, marginBottom: 16,
        animation: shake ? 'pinShake 0.4s ease' : 'none',
      }}>
        <style>{`
          @keyframes pinShake {
            0%,100%{transform:translateX(0)}
            20%{transform:translateX(-8px)}
            40%{transform:translateX(8px)}
            60%{transform:translateX(-6px)}
            80%{transform:translateX(6px)}
          }
        `}</style>
        {[0,1,2,3].map(i => (
          <div key={i} style={{
            width: 14, height: 14, borderRadius: '50%', transform: i < input.length ? 'scale(1.15)' : 'none',
            background: i < input.length ? dotFill : 'transparent',
            border: `2px solid ${i < input.length ? dotFill : sub}`,
            transition: 'background 0.15s, transform 0.15s',
          }}/>
        ))}
      </div>

      {error && (
        <div style={{ color: '#e05555', fontSize: 13, marginBottom: 12, fontWeight: 500 }}>{error}</div>
      )}

      {/* Number pad */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px 24px', width: '100%', maxWidth: 280, marginTop: 8 }}>
        {PAD.map((k, i) => (
          k === '' ? <div key={i}/> : (
            <button key={i} onClick={() => k !== '' && handleKey(k)}
              style={{
                width: 'clamp(48px, 11dvh, 72px)', height: 'clamp(48px, 11dvh, 72px)', justifySelf: 'center', borderRadius: '50%', boxShadow: k === '⌫' ? 'none' : `inset 0 0 0 1px ${p.border}`,
                background: k === '⌫' ? 'transparent' : keyBg,
                border: 'none', cursor: 'pointer',
                fontSize: k === '⌫' ? 22 : 24, fontWeight: 600, color: keyInk,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                WebkitTapHighlightColor: 'transparent',
              }}
            >{k}</button>
          )
        ))}
      </div>

      {mode === 'lock' && onForgot && (
        <button onClick={onForgot} style={{
          marginTop: 28, background: 'none', border: 'none', color: accent, fontSize: 14, cursor: 'pointer', fontWeight: 600,
        }}>Forgot PIN?</button>
      )}

      {/* Remove PIN option in change mode after verify */}
      {mode === 'change' && step === 'enter' && (
        <button onClick={() => onSuccess(undefined)} style={{
          marginTop: 28, background: 'none', border: 'none',
          color: '#e05555', fontSize: 14, cursor: 'pointer', fontWeight: 600,
        }}>Remove PIN</button>
      )}
    </div>
  );
};
