// Input lock while an effect runs (turn banner, rival card reveal, goal, card dealing):
// the table does not accept clicks or drags until it ends.
export const lock = $state({ busy: 0 });

/** Locks the table for `ms` milliseconds. */
export function busyFor(ms: number): void {
  lock.busy++;
  setTimeout(() => {
    lock.busy = Math.max(0, lock.busy - 1);
  }, ms);
}
export function beginBusy(): () => void {
  lock.busy++;
  return () => {
    lock.busy = Math.max(0, lock.busy - 1);
  };
}
export const isLocked = (): boolean => lock.busy > 0;

/** Set for a moment after a drag ends so the release does not count as a click. */
let suppressClick = false;
export function suppressNextClick(): void {
  suppressClick = true;
  setTimeout(() => {
    suppressClick = false;
  }, 50);
}

/**
 * Wraps a click handler of the match screen: ignored right after a drag, and while an effect
 * runs (except inside dialogs and the scoreboard).
 */
export function guarded<E extends Event>(fn: (e: E) => void): (e: E) => void {
  return (e: E) => {
    if (suppressClick) return;
    const el = e.currentTarget as Element | null;
    if (isLocked() && el && el.closest('.game') && !el.closest('.overlay') && !el.closest('.hud')) return;
    fn(e);
  };
}
