// Controller for the local player: the engine asks, the UI answers when the player clicks.
import type { Controller, Game } from '../../game/engine';
import type { CardInstance, Duel, Side } from '../../game/types';
import { schedule, ui } from './session.svelte';

export type Question =
  | { kind: 'mulligan'; next: number; res: (v: boolean) => void }
  | { kind: 'scry'; top: CardInstance; res: (v: boolean) => void }
  | { kind: 'substitutions'; max: number; selected: number[]; res: (v: number[]) => void };

export class HumanController implements Controller {
  phaseWait: { phase: 'planning' | 'play'; res: () => void } | null = null;
  responseWait: { duel: Duel; options: number[]; res: (uid: number | null) => void } | null = null;
  /** Questions outside the turn: mulligan, top card of the deck, substitutions. */
  askWait: Question | null = null;

  turnPhase(g: Game, _side: Side, phase: 'planning' | 'play'): Promise<void> {
    return new Promise((res) => {
      this.phaseWait = { phase, res };
      schedule();
      this.checkAutoEnd(g);
    });
  }
  endPhase(): void {
    const w = this.phaseWait;
    this.phaseWait = null;
    ui.modal = null;
    ui.techSel = {};
    if (w) w.res();
    schedule();
  }
  respond(_g: Game, _side: Side, duel: Duel, options: number[]): Promise<number | null> {
    return new Promise((res) => {
      this.responseWait = { duel, options, res };
      schedule();
    });
  }
  answer(uid: number | null): void {
    const w = this.responseWait;
    this.responseWait = null;
    if (w) w.res(uid);
    schedule();
  }
  mulligan(_g: Game, _side: Side, next: number): Promise<boolean> {
    return new Promise((res) => this.ask({ kind: 'mulligan', next, res }));
  }
  scry(_g: Game, _side: Side, top: CardInstance): Promise<boolean> {
    return new Promise((res) => this.ask({ kind: 'scry', top, res }));
  }
  substitutions(_g: Game, _side: Side, max: number): Promise<number[]> {
    return new Promise((res) => this.ask({ kind: 'substitutions', max, selected: [], res }));
  }
  private ask(q: Question): void {
    this.askWait = q;
    ui.modal = null;
    schedule();
  }
  reply(value: boolean | number[]): void {
    const w = this.askWait;
    this.askWait = null;
    if (w) (w.res as (v: boolean | number[]) => void)(value);
    schedule();
  }
  /** If you lose the ball (or score), the play phase ends by itself. */
  checkAutoEnd(g: Game): void {
    if (this.phaseWait && this.phaseWait.phase === 'play' && g.turnOver)
      setTimeout(() => {
        if (this.phaseWait && g.turnOver) this.endPhase();
      }, 1100);
  }
}
