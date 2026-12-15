import React, { useState } from 'react';
import { ACCENT, palette } from '../theme';
import { RECOVERY_QUESTIONS, normalizeAnswer } from '../security';

type Props = { dark: boolean; onCancel: () => void } & (
  | { mode: 'setup'; onDone: (items: { q: string; answer: string }[]) => void | Promise<void> }
  | { mode: 'answer'; questions: string[]; onCheck: (answers: string[]) => Promise<boolean>; onVerified: () => void }
);

export const RecoveryModal: React.FC<Props> = (props) => {
  const { dark, onCancel } = props;
  const p = palette(dark);
  const [qs, setQs] = useState<string[]>(props.mode === 'answer' ? props.questions : RECOVERY_QUESTIONS.slice(0, 3));
  const [answers, setAnswers] = useState<string[]>(qs.map(() => ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setAt = <T,>(arr: T[], i: number, v: T) => arr.map((x, j) => (j === i ? v : x));
  const ready = answers.every(a => normalizeAnswer(a).length >= 2) && new Set(qs).size === qs.length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setError('');
    if (props.mode === 'setup') {
      await props.onDone(qs.map((q, i) => ({ q, answer: answers[i] })));
    } else if (await props.onCheck(answers)) {
      props.onVerified();
    } else {
      setError("Those answers don't match. Check spelling and try again.");
    }
    setBusy(false);
  }

  const field: React.CSSProperties = {
    width: '100%', padding: '12px 14px', borderRadius: 12, fontSize: 15,
    border: `1.5px solid ${p.border}`, background: p.bg, color: p.ink, outline: 'none',
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: p.bg, overflowY: 'auto' }}>
      <form onSubmit={submit} style={{ maxWidth: 420, margin: '0 auto', padding: '24px 20px 40px' }}>
        <button type="button" onClick={onCancel}
          style={{ background: 'none', border: 'none', color: ACCENT, fontSize: 15, fontWeight: 600, cursor: 'pointer', padding: 0 }}>Cancel</button>
        <div style={{ fontSize: 40, textAlign: 'center', marginTop: 12 }}>{props.mode === 'setup' ? '🛟' : '🔑'}</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: p.ink, textAlign: 'center', marginTop: 8 }}>
          {props.mode === 'setup' ? 'Recovery questions' : 'Forgot your PIN?'}
        </div>
        <div style={{ fontSize: 14, color: p.sub, textAlign: 'center', margin: '6px 0 22px', lineHeight: 1.45 }}>
          {props.mode === 'setup'
            ? "Pick 3 favourite things you know well. If you forget your PIN, answering them lets you set a new one."
            : 'Answer your 3 recovery questions to set a new PIN.'}
        </div>

        {qs.map((q, i) => (
          <div key={i} style={{ background: p.card, border: `1px solid ${p.border}`, borderRadius: 16, padding: 14, marginBottom: 12 }}>
            {props.mode === 'setup' ? (
              <select value={q} aria-label={`Question ${i + 1}`} onChange={e => setQs(setAt(qs, i, e.target.value))}
                style={{ ...field, marginBottom: 10, fontWeight: 600 }}>
                {RECOVERY_QUESTIONS.map(opt => (
                  <option key={opt} value={opt} disabled={opt !== q && qs.includes(opt)}>{opt}</option>
                ))}
              </select>
            ) : (
              <div style={{ fontSize: 15, fontWeight: 700, color: p.ink, marginBottom: 10 }}>{i + 1}. {q}</div>
            )}
            <input value={answers[i]} onChange={e => setAnswers(setAt(answers, i, e.target.value))}
              aria-label={`Answer ${i + 1}`} placeholder="Your answer" autoComplete="off" maxLength={60} style={field} />
          </div>
        ))}

        <div style={{ fontSize: 12, color: p.faint, marginBottom: 14 }}>Answers aren't case-sensitive.</div>
        {error && <div style={{ color: '#E24B4A', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>{error}</div>}
        <button type="submit" disabled={!ready || busy} style={{
          width: '100%', padding: 14, borderRadius: 14, border: 'none', fontSize: 16, fontWeight: 700, cursor: 'pointer',
          background: ready ? ACCENT : p.cardHi, color: ready ? '#fff' : p.sub,
        }}>{busy ? 'Checking…' : props.mode === 'setup' ? 'Save questions' : 'Continue'}</button>
      </form>
    </div>
  );
};
