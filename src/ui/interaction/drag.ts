// Dragging cards from your hand (mouse and touch, with pointer events).
//  - Drop on a highlighted place of the pitch to play the card there (the highlight comes
//    from dropTargets(), drawn by the board components while ui.dragUid is set).
//  - Drop over the hand strip to move the card to another place in your hand.
import { mount, unmount } from 'svelte';
import Card from '../components/cards/Card.svelte';
import type { Line, PitchZone } from '../../game/types';
import { layout } from '../layout';
import { playCard, reorderHand } from '../state/actions';
import { isLocked, suppressNextClick } from '../state/interaction.svelte';
import { schedule, ui } from '../state/session.svelte';
import { hidePeek, hideTooltip } from './hover';

interface DragState {
  uid: number;
  x0: number;
  y0: number;
  started: boolean;
  ghost?: HTMLElement;
  ghostCard?: ReturnType<typeof mount>;
  hot?: HTMLElement | null;
  insertAt?: number | null;
}

let drag: DragState | null = null;
let insertMarker: HTMLElement;
const appEl = () => document.getElementById('app') as HTMLElement;

/** Called from a hand card's pointerdown. The drag starts after moving 10 px. */
export function beginHandDrag(e: PointerEvent, uid: number): void {
  if (e.button > 0 || !ui.g || isLocked()) return;
  drag = { uid, x0: e.clientX, y0: e.clientY, started: false };
}

function start(d: DragState): void {
  const g = ui.g;
  const inst = g?.sides.A.hand.find((c) => c.uid === d.uid);
  if (!g || !inst) {
    drag = null;
    return;
  }
  d.started = true;
  ui.dragUid = inst.uid;
  document.body.classList.add('dragging');
  hidePeek();
  hideTooltip();
  const ghost = document.createElement('div');
  ghost.className = 'ghost';
  ghost.style.transform = `translate(-50%,-50%) scale(${0.6 * layout.zoom}) rotate(-4deg)`;
  document.body.appendChild(ghost);
  d.ghost = ghost;
  d.ghostCard = mount(Card, { target: ghost, props: { cardId: inst.cardId } });
  schedule();
}

function cleanup(d: DragState): void {
  if (d.ghostCard) unmount(d.ghostCard);
  d.ghost?.remove();
  d.hot?.classList.remove('drop-hot');
  insertMarker.classList.remove('on');
  document.body.classList.remove('dragging');
  ui.dragUid = null;
}

function onMove(e: PointerEvent): void {
  const d = drag;
  if (!d) return;
  if (!d.started) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 10) return;
    start(d);
    if (!d.started) return;
  }
  const ghost = d.ghost as HTMLElement;
  ghost.style.left = e.clientX + 'px';
  ghost.style.top = e.clientY + 'px';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const hot = (under?.closest('.drop-ok') as HTMLElement | null) ?? null;
  if (hot !== d.hot) d.hot?.classList.remove('drop-hot');
  d.hot = hot;
  hot?.classList.add('drop-hot');
  // over the hand strip (and not over a place to play it): reorder
  const Z = layout.zoom;
  d.insertAt = null;
  if (!hot && e.clientY > window.innerHeight - 150 * Z) {
    const xs = [...appEl().querySelectorAll<HTMLElement>('.hand-card')]
      .filter((el) => Number(el.dataset.uid) !== d.uid)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      });
    if (xs.length) {
      const i = xs.filter((x) => x < e.clientX).length;
      d.insertAt = i;
      const x = i === 0 ? xs[0] - 40 * Z : i === xs.length ? xs[xs.length - 1] + 40 * Z : (xs[i - 1] + xs[i]) / 2;
      insertMarker.style.left = x + 'px';
      insertMarker.style.height = 120 * Z + 'px';
    }
  }
  insertMarker.classList.toggle('on', d.insertAt != null);
}

function onUp(): void {
  const d = drag;
  drag = null;
  if (!d || !d.started) return;
  suppressNextClick();
  const rect = (d.ghost?.firstElementChild as HTMLElement).getBoundingClientRect();
  const hot = d.hot;
  cleanup(d);
  if (!hot && d.insertAt != null) reorderHand(d.uid, d.insertAt, rect);
  if (hot) {
    const line = (hot.dataset.col || hot.dataset.line || null) as Line | PitchZone | null;
    const target = hot.classList.contains('unit') ? Number(hot.dataset.uid) : null;
    playCard(d.uid, line, target, rect);
  }
  hidePeek();
  schedule();
}

function onCancel(): void {
  const d = drag;
  drag = null;
  if (d?.started) cleanup(d);
  schedule();
}

export function installDrag(): void {
  insertMarker = document.createElement('div');
  insertMarker.id = 'hand-insert';
  document.body.appendChild(insertMarker);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}
