/**
 * A global stack of BACK interceptors (phone Back button, back gesture,
 * browser back).
 *
 * Tabs have their own inner screens (Journal: list → read → write) and
 * full-screen sheets. Components register a handler here while they have
 * somewhere to go back TO; the most recent handler runs first and, if it
 * returns true, the press is consumed.
 *
 * How the press reaches us: while any handler is registered we keep one extra
 * history entry. Back pops it, `popstate` fires, and we run the handlers. This
 * works in a browser and in a WebView shell whose Back button calls
 * webView.goBack() (Capacitor's default), with no shell code. A shell that
 * handles Back itself can call `runBackHandlers()` (exposed on window as
 * `myDiaryBack`) and skip the default when it returns true.
 */
export type BackHandler = () => boolean;

const handlers: BackHandler[] = [];
let armed = false;      // our extra history entry is in place
let ignorePops = 0;     // pops we caused ourselves via history.back()

function sync() {
  setTimeout(() => {
    if (handlers.length && !armed) {
      history.pushState({ myDiaryBack: true }, '');
      armed = true;
    } else if (!handlers.length && armed) {
      armed = false;
      ignorePops++;
      history.back();
    }
  }, 0);
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorePops) { ignorePops--; return; }
    if (!armed) return;
    armed = false;        // the user's Back used up our entry
    runBackHandlers();
    sync();               // put it back if somewhere to go back to remains
  });
  (window as any).myDiaryBack = () => runBackHandlers();
}

/** Register a BACK interceptor. Returns an unregister function. */
export function pushBackHandler(h: BackHandler): () => void {
  handlers.push(h);
  sync();
  return () => {
    const i = handlers.lastIndexOf(h);
    if (i >= 0) handlers.splice(i, 1);
    sync();
  };
}

/** Run handlers most-recent-first; stop at the first that consumes the press. */
export function runBackHandlers(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    try { if (handlers[i]()) return true; } catch { /* ignore, try the next */ }
  }
  return false;
}
