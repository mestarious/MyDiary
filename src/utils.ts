export function getTodayYMD(): string {
  return new Date().toISOString().slice(0, 10);
}

export function playCoinSound(): void {}
