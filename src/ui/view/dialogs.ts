// Which dialog shows now. Engine questions come first: a response window during a duel,
// then mulligan / top card / substitutions; otherwise the dialog the player opened.
import type { Game } from '../../game/engine';
import type { CardInstance } from '../../game/types';
import type { Question } from '../state/human';
import { ui, type Modal, type Versus } from '../state/session.svelte';

export type ActiveDialog =
  | { kind: 'response'; g: Game; wait: NonNullable<NonNullable<typeof ui.human>['responseWait']> }
  | { kind: 'versus'; g: Game; v: Versus }
  | { kind: 'ask'; g: Game; q: Question }
  | { kind: 'hand'; g: Game; inst: CardInstance }
  | { kind: 'menu'; m: Extract<Modal, { kind: 'help' | 'show' | 'deck' }> }
  | { kind: 'game'; g: Game; m: Extract<Modal, { kind: 'final' | 'pile' | 'unit' | 'log' }> };

export function activeDialog(g: Game | null): ActiveDialog | null {
  const H = ui.human;
  const m = ui.modal;
  if (g && ui.versus && m?.kind !== 'help' && m?.kind !== 'show') return { kind: 'versus', g, v: ui.versus };
  if (g && H && !g.over) {
    if (H.responseWait) return { kind: 'response', g, wait: H.responseWait };
    if (H.askWait && m?.kind !== 'show') return { kind: 'ask', g, q: H.askWait };
  }
  if (!m) return null;
  if (m.kind === 'help' || m.kind === 'show' || m.kind === 'deck') return { kind: 'menu', m };
  if (!g) return null;
  if (m.kind === 'hand') {
    const inst = g.sides.A.hand.find((c) => c.uid === m.uid);
    return inst ? { kind: 'hand', g, inst } : null;
  }
  return { kind: 'game', g, m };
}
