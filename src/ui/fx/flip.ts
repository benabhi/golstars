// FLIP animations: cards keep a stable data-fid (their uid) wherever they are drawn.
// Before a frame we record their rectangles; after it, each card animates from its
// previous place. New cards fly from the deck (own hand), are revealed big (rival plays)
// or pop in.
import { layout } from '../layout';
import { ui } from '../state/session.svelte';
import { busyFor } from '../state/interaction.svelte';
import { EASE, pop, prefersReducedMotion } from './motion';
import { revealRivalCard } from './reveal';

const tracked = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-fid]')].filter((el) => !el.closest('.overlay'));

export function snapshot(root: HTMLElement): Map<string, DOMRect> {
  const m = new Map<string, DOMRect>();
  for (const el of tracked(root)) m.set(el.dataset.fid as string, el.getBoundingClientRect());
  return m;
}

export function animateFrom(root: HTMLElement, prev: Map<string, DOMRect>): void {
  const first = prev.size === 0;
  let dealt = 0;
  let dealEnd = 0;
  for (const el of tracked(root)) {
    const id = el.dataset.fid as string;
    if (ui.hidden.has(id)) el.style.opacity = '0';
    if (prefersReducedMotion()) continue;
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let o = prev.get(id);
    let delay = 0;
    if (!o) {
      const own = el.dataset.own;
      if (id === 'ball' || id.startsWith('duel') || id.startsWith('toast')) {
        pop(el);
        continue;
      }
      if (own === 'B' && !first) {
        revealRivalCard(el);
        continue;
      }
      if (own === 'A' && el.classList.contains('hand-card')) {
        const deck = root.querySelector('[data-pile="A-deck"]');
        if (deck) {
          o = deck.getBoundingClientRect();
          delay = dealt++ * 90;
        }
      }
      if (!o) {
        pop(el);
        continue;
      }
    }
    const Z = layout.zoom;
    const dx = (o.left + o.width / 2 - (r.left + r.width / 2)) / Z;
    const dy = (o.top + o.height / 2 - (r.top + r.height / 2)) / Z;
    const s = Math.max(0.15, Math.min(4, o.width / r.width));
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(s - 1) < 0.03) continue;
    const spin = id === 'ball' ? [{ rotate: `${dx > 0 ? -540 : 540}deg` }, { rotate: '0deg' }] : null;
    if (delay) dealEnd = Math.max(dealEnd, delay + 520);
    el.animate(
      [
        { translate: `${dx}px ${dy}px`, scale: `${s}`, ...(spin ? spin[0] : {}) },
        { translate: '0px 0px', scale: '1', ...(spin ? spin[1] : {}) },
      ],
      { duration: id === 'ball' ? 650 : 520, delay, easing: EASE, fill: 'backwards' },
    );
  }
  if (dealEnd > 300) busyFor(dealEnd);
}
