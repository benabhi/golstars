// UI session state and the render loop.
// -----------------------------------------------------------------------------
// The rules engine is a plain mutable object. The UI keeps its own plain state (`ui`)
// and redraws through one reactive signal, `view.frame`: every engine event or UI action
// calls schedule(), which on the next animation frame
//   1. records where every card is on screen (elements with data-fid),
//   2. publishes a new frame so Svelte updates the DOM synchronously,
//   3. animates each card from its old place to the new one (FLIP), so a card "flies"
//      from the hand to the pitch, from the deck to the hand or from the hand to the bench.
// Components read `view.frame` (directly or through `useFrame()`) so they re-run on each frame.
// -----------------------------------------------------------------------------
import { flushSync } from 'svelte';
import { COACHES } from '../../game/cards/catalog';
import type { Game } from '../../game/engine';
import type { MatchMode, Side } from '../../game/types';
import { animateFrom, snapshot } from '../fx/flip';
import { showTurnBanner } from '../fx/banner';
import { goalCelebration } from '../fx/goal';
import { sfx } from '../audio/audio';
import { t } from '../../i18n';
import type { HumanController } from './human';
import type { LiveStats } from '../components/cards/Card.svelte';
import { storage } from './storage';

export type HandType = 'player' | 'technique' | 'quick' | 'tactic' | 'condition' | 'equipment';

export type Modal =
  | { kind: 'help' }
  | { kind: 'deck'; id: string }
  | { kind: 'final' }
  | { kind: 'show'; id: string; live?: LiveStats | null; back?: Modal | null }
  | { kind: 'pile'; side: Side; which: 'deck' | 'bench' | 'sentOff' }
  | { kind: 'hand'; uid: number }
  | { kind: 'unit'; uid: number }
  | { kind: 'log' };

/** The "VS" screen before kick-off: both coaches and who is ready. */
export interface Versus {
  coaches: Record<Side, string>;
  ready: Record<Side, boolean>;
}

export interface Toast {
  text: string;
  side: Side | null;
  n: number;
}

const MODES: MatchMode[] = ['friendly', 'knockout', 'cup'];
const savedMode = storage.get<MatchMode>('mode', 'friendly');
const savedCoach = storage.get('coach', 'montes');

/** Plain (non-reactive) UI state. Change it, then call schedule(). */
export const ui = {
  screen: 'menu' as 'menu' | 'game',
  mode: MODES.includes(savedMode) ? savedMode : ('friendly' as MatchMode),
  level: (storage.get<number>('level', 1) === 0 ? 0 : 1) as 0 | 1,
  tips: storage.get('tips', true),
  coach: COACHES[savedCoach] ? savedCoach : 'montes',
  g: null as Game | null,
  human: null as HumanController | null,
  modal: null as Modal | null,
  versus: null as Versus | null,
  /** Technique picked for each action ("type:actor" -> card uid). */
  techSel: {} as Record<string, number | undefined>,
  toast: null as Toast | null,
  toastN: 0,
  toastTimer: 0 as ReturnType<typeof setTimeout> | 0,
  /** Log entries already seen (to raise toasts and the goal celebration once). */
  seen: 0,
  /** Cards hidden while their reveal animation runs. */
  hidden: new Set<string>(),
  dragUid: null as number | null,
  /** Where a card was before a drag or a dialog play, to fly it from there. */
  flipFrom: null as { fid: string; rect: DOMRect } | null,
  handFilter: null as HandType | null,
  lastTurn: null as Side | null,
  lastRound: 0,
  finalShown: false,
  menuShown: false,
};

export interface Frame {
  rev: number;
  g: Game | null;
}
let frame = $state.raw<Frame>({ rev: 0, g: null });

/** Reactive access to the current frame. */
export const view = {
  get frame(): Frame {
    return frame;
  },
};

let pending = false;
export function schedule(): void {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    render();
  });
}

const appEl = () => document.getElementById('app');

function render(): void {
  const g = ui.g;
  if (ui.screen !== 'game' || !g) {
    frame = { rev: frame.rev + 1, g: null };
    return;
  }
  checkLog(g);
  if (g.over && !ui.finalShown) {
    ui.finalShown = true;
    setTimeout(() => {
      if (ui.g === g) {
        ui.modal = { kind: 'final' };
        schedule();
      }
    }, 1600);
  }
  const root = appEl();
  const prev = root ? snapshot(root) : new Map<string, DOMRect>();
  if (ui.flipFrom) {
    prev.set(ui.flipFrom.fid, ui.flipFrom.rect);
    ui.flipFrom = null;
  }
  frame = { rev: frame.rev + 1, g };
  flushSync();
  if (root) animateFrom(root, prev);
  turnBanner(g);
}

/** Shows the turn banner when the turn or the round changes. */
function turnBanner(g: Game): void {
  if (g.over || !g.turnSide) return;
  if (g.turnSide !== ui.lastTurn || g.round !== ui.lastRound) {
    const side = g.turnSide;
    ui.lastTurn = side;
    ui.lastRound = g.round;
    showTurnBanner(
      side === 'A' ? t('ui.fx.yourTurn') : t('ui.fx.rivalTurn'),
      t('ui.fx.round', { round: Math.min(g.round, g.maxRound) }),
      side === 'A' ? 'rgba(36,86,196,.92)' : 'rgba(176,23,42,.92)',
    );
  }
}

/** New log entries: a goal starts the celebration; duel results show a toast for 2 s. */
function checkLog(g: Game): void {
  const fresh = g.log.length - ui.seen;
  if (fresh <= 0) return;
  ui.seen = g.log.length;
  const news = g.log.slice(0, fresh);
  if (news.some((l) => l.final)) sfx.finalWhistle();
  else if (news.some((l) => l.kind === 'play')) sfx.card();
  // the final whistle is logged with the goal style, but it is not a goal
  const goal = news.find((l) => l.kind === 'goal' && !l.final);
  if (goal) {
    const subtitle = goal.goal ? t('ui.fx.goalSubtitle', goal.goal) : goal.text;
    goalCelebration(subtitle, goal.side);
    sfx.goal();
    ui.toast = null;
    return;
  }
  const pick = news.find((l) => ['ok', 'warn'].includes(l.kind) || (l.kind === 'info' && l.toast));
  if (!pick) return;
  if (pick.kind === 'ok') (pick.side === 'B' ? sfx.bad : sfx.good)();
  else if (pick.kind === 'warn') sfx.bad();
  ui.toast = { text: pick.text, side: pick.side, n: ++ui.toastN };
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    ui.toast = null;
    schedule();
  }, 2000);
}
