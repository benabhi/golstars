// Everything the player can do. Each action changes the engine or the UI state and
// schedules a redraw. Components call these from their event handlers.
import { AIController } from '../../game/ai';
import { COACHES } from '../../game/cards/catalog';
import { deckFor } from '../../game/cards/decks';
import { Game } from '../../game/engine';
import type { ActionType, Line, MatchMode, PitchZone, Side } from '../../game/types';
import { cardName, t } from '../../i18n';
import type { LiveStats } from '../components/cards/Card.svelte';
import { sfx } from '../audio/audio';
import { bannersDone } from '../fx/banner';
import { fxLayer } from '../fx/motion';
import { HumanController } from './human';
import { schedule, ui, type HandType, type Modal } from './session.svelte';
import { storage } from './storage';

/** Hand filter types in display order (keys 1 to 6). */
export const HAND_TYPES: HandType[] = ['player', 'technique', 'quick', 'tactic', 'condition', 'equipment'];

// ------------------------------------------------------------ menu
export function setMode(mode: MatchMode): void {
  ui.mode = mode;
  storage.set('mode', mode);
  schedule();
}
export function setLevel(level: 0 | 1): void {
  ui.level = level;
  storage.set('level', level);
  schedule();
}
export function toggleTips(): void {
  ui.tips = !ui.tips;
  storage.set('tips', ui.tips);
  schedule();
}
export function pickCoach(id: string): void {
  ui.coach = id;
  storage.set('coach', id);
  schedule();
}

/** Waits until the turn banner has been drawn and has finished, so every turn is seen. */
async function waitForTurnBanner(): Promise<void> {
  // the banner is queued on the next frame; the timeout keeps a hidden tab moving
  await new Promise<void>((r) => {
    requestAnimationFrame(() => requestAnimationFrame(() => r()));
    setTimeout(r, 120);
  });
  await bannersDone();
}

/** Sets up a match and shows the "VS" screen; the match starts when both sides are ready. */
export function startGame(): void {
  const human = new HumanController();
  const ai = new AIController({ level: ui.level, think: 520 });
  const others = Object.keys(COACHES).filter((k) => k !== ui.coach);
  const rivalCoach = others[Math.floor(Math.random() * others.length)];
  const g = new Game({
    controllers: { A: human, B: ai },
    names: { A: t('game.teams.A'), B: t('game.teams.B') },
    decks: { A: deckFor(ui.coach), B: deckFor(rivalCoach) },
    mode: ui.mode,
    delay: 700,
    turnGate: waitForTurnBanner,
  });
  // the keepers are on the pitch before the "VS" screen, so they never animate over a dialog
  g.placeStartingKeepers();
  ui.g = g;
  ui.human = human;
  ui.screen = 'game';
  ui.modal = null;
  ui.techSel = {};
  ui.seen = g.log.length;
  ui.toast = null;
  ui.hidden.clear();
  ui.lastTurn = null;
  ui.lastRound = 0;
  ui.finalShown = false;
  fxLayer().innerHTML = '';
  g.on(schedule);
  window.scrollTo(0, 0);
  // the computer is always ready; a human opponent would confirm from their side
  ui.versus = { coaches: { A: ui.coach, B: rivalCoach }, ready: { A: false, B: true } };
  schedule();
}

/** A side is ready on the "VS" screen. When both are, the match starts. */
export function setReady(side: Side): void {
  const v = ui.versus;
  const g = ui.g;
  if (!v || !g) return;
  v.ready[side] = true;
  schedule();
  if (!v.ready.A || !v.ready.B) return;
  sfx.kickOff();
  setTimeout(() => {
    if (ui.g !== g) return;
    ui.versus = null;
    schedule();
    void g.start().then(schedule);
  }, 450);
}

export function goToMenu(): void {
  ui.menuShown = false;
  ui.versus = null;
  ui.screen = 'menu';
  ui.g = null;
  ui.modal = null;
  fxLayer().innerHTML = '';
  window.scrollTo(0, 0);
  schedule();
}

// ------------------------------------------------------------ dialogs
export function openModal(m: Modal): void {
  ui.modal = m;
  schedule();
}
/** Closes the open dialog. The big card view goes back to the dialog it came from. */
export function closeModal(): void {
  ui.modal = ui.modal?.kind === 'show' ? (ui.modal.back ?? null) : null;
  schedule();
}
/** Shows a card big, on its own (magnifier). */
export function zoomCard(id: string, live: LiveStats | null = null): void {
  openModal({ kind: 'show', id, live, back: ui.modal });
}

// ------------------------------------------------------------ hand
export function toggleHandFilter(type: HandType): void {
  ui.handFilter = ui.handFilter === type ? null : type;
  schedule();
}
export function clearHandFilter(): void {
  ui.handFilter = null;
  schedule();
}
/** Hand filter group of a card type (every card type except coach is a group). */
export const handType = (type: string): HandType => type as HandType;

/** Sorts your hand by type, then cost, then name. */
export function sortHand(): void {
  const g = ui.g;
  if (!g) return;
  const order = Object.fromEntries(HAND_TYPES.map((k, i) => [k, i]));
  g.sides.A.hand.sort((a, b) => {
    const A = g.card(a);
    const B = g.card(b);
    return (
      order[handType(A.type)] - order[handType(B.type)] ||
      A.cost - B.cost ||
      cardName(a.cardId).localeCompare(cardName(b.cardId))
    );
  });
  schedule();
}

/** Moves a card inside your hand (drag to reorder). */
export function reorderHand(uid: number, index: number, from: DOMRect): void {
  const hand = ui.g?.sides.A.hand;
  if (!hand) return;
  const k = hand.findIndex((c) => c.uid === uid);
  if (k < 0) return;
  const [inst] = hand.splice(k, 1);
  hand.splice(index, 0, inst);
  ui.flipFrom = { fid: String(uid), rect: from };
}

// ------------------------------------------------------------ playing
/** Plays a card from your hand; `from` is where the card is drawn now, to fly it from there. */
export function playCard(
  uid: number,
  line: Line | PitchZone | null,
  target: number | null,
  from: DOMRect | null,
): boolean {
  const g = ui.g;
  if (!g) return false;
  ui.modal = null;
  if (from) ui.flipFrom = { fid: String(uid), rect: from };
  const ok = g.playCard('A', uid, line, target);
  if (!ok) ui.flipFrom = null;
  schedule();
  return ok;
}
export function moveUnit(uid: number, line: Line): void {
  if (ui.g?.moveUnit('A', uid, line)) ui.modal = null;
  schedule();
}
export function useAbility(uid: number, abilityId: string): void {
  ui.g?.useAbility('A', uid, abilityId);
  ui.modal = null;
  schedule();
}
export function useCoach(): void {
  ui.g?.useCoach('A');
  schedule();
}
export function endPhase(): void {
  const g = ui.g;
  if (g && ui.human?.phaseWait && !g.busy) ui.human.endPhase();
}
export function toggleTechnique(key: string, uid: number): void {
  ui.techSel[key] = ui.techSel[key] === uid ? undefined : uid;
  schedule();
}
export async function doAction(type: ActionType, actor: number | null): Promise<void> {
  const g = ui.g;
  const H = ui.human;
  if (!g || !H || !H.phaseWait || g.busy) return;
  const key = `${type}:${actor}`;
  const tech = ui.techSel[key] || null;
  ui.techSel = {};
  const p = g.act('A', { type, actor, tech });
  schedule();
  await p;
  H.checkAutoEnd(g);
  schedule();
}
export function respond(uid: number | null): void {
  if (ui.human?.responseWait) ui.human.answer(uid);
}

// ------------------------------------------------------------ questions
export function answerAsk(value: boolean | 'subs' | 'none'): void {
  const q = ui.human?.askWait;
  if (!q || !ui.human) return;
  if (q.kind === 'substitutions') ui.human.reply(value === 'subs' ? q.selected : []);
  else ui.human.reply(value === true);
}
export function toggleSubstitution(uid: number): void {
  const q = ui.human?.askWait;
  if (!q || q.kind !== 'substitutions') return;
  if (q.selected.includes(uid)) q.selected = q.selected.filter((x) => x !== uid);
  else if (q.selected.length < q.max) q.selected.push(uid);
  else q.selected = [...q.selected.slice(1), uid];
  schedule();
}
