export const ACCENT = '#8B5CF6';
export const ACCENT_GRAD = 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)';

export function palette(dark: boolean) {
  return dark
    ? { bg: '#050505', card: '#111114', cardHi: '#18181d', border: 'rgba(255,255,255,0.07)', ink: '#ffffff', sub: 'rgba(255,255,255,0.5)', faint: 'rgba(255,255,255,0.25)' }
    : { bg: '#ffffff', card: '#f5f5f8', cardHi: '#ececf2', border: 'rgba(0,0,0,0.07)', ink: '#111827', sub: '#6b7280', faint: 'rgba(0,0,0,0.25)' };
}

export const MOOD_EMOJI: Record<'amazing' | 'good' | 'okay' | 'bad' | 'terrible', string> = { amazing: '🤩', good: '😊', okay: '😐', bad: '😔', terrible: '😢' };
