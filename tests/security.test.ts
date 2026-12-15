import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkPin, checkPinGuarded, checkRecovery, checkRecoveryGuarded, hashRecovery, pinFields, pinWaitMs } from '../src/security';
import { defaultState } from '../src/state/defaultState';
import type { AppState } from '../src/types';

const memStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
};
beforeEach(() => { vi.stubGlobal('localStorage', memStore()); });

const withPin = async (pin: string, salt = 'salt123'): Promise<AppState> => ({ ...defaultState, ...(await pinFields(pin, salt)) });

describe('PIN', () => {
  it('accepts the right PIN and rejects a wrong one', async () => {
    const s = await withPin('1234');
    expect(s.pin).toBeUndefined();
    expect(await checkPin(s, '1234')).toBe(true);
    expect(await checkPin(s, '4321')).toBe(false);
  });

  it('still opens with a legacy plain-text PIN', async () => {
    const s = { ...defaultState, pin: '0007' };
    expect(await checkPin(s, '0007')).toBe(true);
    expect(await checkPin(s, '7000')).toBe(false);
  });

  it('recovery answers ignore case and extra spaces', async () => {
    const s = { ...(await withPin('1111')), recovery: await hashRecovery('salt123', [
      { q: 'a?', answer: 'Biryani' }, { q: 'b?', answer: 'deep  blue' }, { q: 'c?', answer: 'Lahore' }]) };
    expect(await checkRecovery(s, [' biryani', 'Deep Blue', 'LAHORE '])).toBe(true);
    expect(await checkRecovery(s, ['biryani', 'blue', 'lahore'])).toBe(false);
    expect(await checkRecovery(s, ['biryani', 'deep blue'])).toBe(false);
  });
});

describe('wrong-guess limit', () => {
  it('makes the user wait after 5 wrong tries, even with the right PIN', async () => {
    const s = await withPin('1234');
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) expect(await checkPinGuarded(s, '0000', t0)).toBe(false);
    expect(pinWaitMs(t0)).toBe(0);
    expect(await checkPinGuarded(s, '0000', t0)).toBe(false);   // 5th wrong
    expect(pinWaitMs(t0)).toBe(30_000);
    expect(await checkPinGuarded(s, '1234', t0 + 1000)).toBe(false); // still waiting
    expect(await checkPinGuarded(s, '1234', t0 + 30_000)).toBe(true);
    expect(pinWaitMs(t0 + 30_000)).toBe(0);
  });

  it('doubles the wait after each further wrong try', async () => {
    const s = await withPin('1234');
    let t = 0;
    for (let i = 0; i < 5; i++) await checkPinGuarded(s, '0000', t);
    t += 30_000;
    await checkPinGuarded(s, '0000', t);
    expect(pinWaitMs(t)).toBe(60_000);
  });

  it('wrong recovery answers count too', async () => {
    const s = { ...(await withPin('1234')), recovery: await hashRecovery('salt123', [{ q: 'a?', answer: 'x1' }]) };
    for (let i = 0; i < 5; i++) await checkRecoveryGuarded(s, ['no'], 0);
    expect(pinWaitMs(0)).toBeGreaterThan(0);
  });
});
