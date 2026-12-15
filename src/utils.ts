export function localYmd(d: Date | string = new Date()): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

export function getTodayYMD(): string {
  return localYmd();
}

export function playCoinSound(): void {}

export function calcStreak(createdAts: string[]): number {
  const days = new Set(createdAts.map(localYmd));
  const t = new Date();
  let streak = 0;
  for (let i = 0; i < 3650; i++) {
    if (days.has(localYmd(new Date(t.getFullYear(), t.getMonth(), t.getDate() - i)))) streak++;
    else if (i > 0) break; // today not written yet doesn't break the streak
  }
  return streak;
}

export function calcLongest(createdAts: string[]): number {
  const days = [...new Set(createdAts.map(localYmd))].sort();
  let max = 0, cur = 0, prev = '';
  for (const d of days) {
    const p = new Date(d + 'T12:00:00'); p.setDate(p.getDate() - 1);
    cur = prev === localYmd(p) ? cur + 1 : 1;
    max = Math.max(max, cur);
    prev = d;
  }
  return max;
}
