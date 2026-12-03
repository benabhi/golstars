// Computer opponent.
// -----------------------------------------------------------------------------
// Just another controller: it sees the same state a player would see and decides.
// It is heuristic (no search) so it is fast and easy to tune. Difficulty is set with
// `level` (0 easy, 1 normal).
// -----------------------------------------------------------------------------
import { NATURAL_LINE, other, type Controller, type Game } from './engine';
import type { ActionPreview, CardInstance, Duel, PlayerCard, Side, Unit } from './types';

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const SET_PIECES = ['freeKick', 'penalty', 'cornerCross', 'freeKickCross'];

export interface AIOptions {
  level?: 0 | 1;
  /** Pause between AI moves, in ms, so the player can follow them. */
  think?: number;
}

export class AIController implements Controller {
  readonly level: 0 | 1;
  readonly think: number;

  constructor({ level = 1, think = 0 }: AIOptions = {}) {
    this.level = level;
    this.think = think;
  }

  private async wait(g: Game): Promise<void> {
    if (this.think) await g.pause(this.think);
  }

  // ------------------------------------------------------------ phases
  async turnPhase(g: Game, side: Side, phase: 'planning' | 'play'): Promise<void> {
    if (phase === 'planning') return this.planning(g, side);
    return this.play(g, side);
  }

  /** Value of putting a player on the pitch now: fill empty lines first, then quality. */
  private playerScore(g: Game, side: Side, inst: CardInstance): number {
    const c = g.card(inst) as PlayerCard;
    const line = NATURAL_LINE[c.position];
    const n = g.lineUnits(side, line).length;
    let v = c.cost * 2 + Object.values(c.stats).reduce((a, b) => a + (b ?? 0), 0) / 4;
    if (line === 'GK') v += n ? -99 : 30;
    else if (n === 0) v += 14;
    else if (n === 1) v += 5;
    else v -= n * 2;
    if (c.star) v += 4;
    return v;
  }

  private async planning(g: Game, side: Side): Promise<void> {
    const S = g.sides[side];
    const quicks = S.hand.filter((c) => g.card(c).type === 'quick');
    // keep Momentum to answer in the opponent's turn (normal difficulty)
    const reserve =
      this.level >= 1 && quicks.length && g.round >= 3 && g.allUnits(side).length >= 4
        ? Math.min(2, Math.min(...quicks.map((c) => g.card(c).cost)))
        : 0;
    for (let guard = 0; guard < 20; guard++) {
      const budget = S.momentum - reserve;
      const players = S.hand.filter(
        (c) => g.card(c).type === 'player' && g.card(c).cost <= budget && g.canPlay(side, c).ok,
      );
      players.sort((a, b) => this.playerScore(g, side, b) - this.playerScore(g, side, a));
      const best = players[0];
      if (best && this.playerScore(g, side, best) > 0) {
        g.playCard(side, best.uid);
        await this.wait(g);
        continue;
      }
      const isPlanningQuick = (c: CardInstance) => {
        const cd = g.card(c);
        return cd.type === 'quick' && !!cd.planning;
      };
      const others = S.hand
        .filter((c) => ['tactic', 'condition', 'equipment'].includes(g.card(c).type) || isPlanningQuick(c))
        .filter((c) => g.card(c).cost <= budget && g.canPlay(side, c).ok);
      const recovery = others.find(isPlanningQuick);
      if (recovery) {
        g.playCard(side, recovery.uid);
        await this.wait(g);
        continue;
      }
      const eq = others.find((c) => g.card(c).type === 'equipment');
      if (eq && g.allUnits(side).length >= 3) {
        g.playCard(side, eq.uid, null, this.equipTarget(g, side, eq));
        await this.wait(g);
        continue;
      }
      const pick =
        others.find((c) => g.card(c).type === 'tactic' && !S.tactics.some((tac) => tac.cardId === c.cardId)) ||
        others.find((c) => {
          const cd = g.card(c);
          if (cd.type !== 'condition') return false;
          const cur = g.conditions[cd.condition];
          return !cur || cur.owner !== side;
        });
      if (pick) {
        g.playCard(side, pick.uid);
        await this.wait(g);
        continue;
      }
      break;
    }
    // coach ability
    const coach = g.coachAbility(side);
    if (coach && coach.ok) {
      const kind = coach.coach.coachAbility;
      const fresh = g
        .allUnits(side)
        .filter((u) => u.enteredTurn === g.turnNo && !g.hasKeyword(u, 'speedy') && u.line !== 'GK');
      const oppAttackers = g.lineUnits(other(side), 'ATT').length;
      if (kind === 'instantWarmUp' && g.ball.owner === side && fresh.length >= 2) g.useCoach(side);
      if (kind === 'defensiveWall' && g.round >= 4 && oppAttackers >= 2 && g.lineUnits(side, 'DEF').length >= 1)
        g.useCoach(side);
      if (coach.ok && kind === 'defensiveWall' && g.round >= g.maxRound - 1 && g.lineUnits(side, 'DEF').length)
        g.useCoach(side);
      await this.wait(g);
    }
  }

  /** Who gets the equipment: boots to the best dribbler, armband where there are more teammates, the rest to the most expensive. */
  private equipTarget(g: Game, side: Side, inst: CardInstance): number | null {
    const id = inst.cardId;
    const targets = g.equipTargets(side, inst);
    const score = (u: Unit) => {
      const c = g.playerCard(u);
      if (id === 'studdedBoots') return (c.stats.dribble || 1) + (u.line === 'GK' ? -9 : 0);
      if (id === 'captainArmband') return g.lineUnits(side, u.line).length * 3 - (u.line === 'GK' ? 20 : 0);
      return c.cost + (c.star ? 3 : 0);
    };
    targets.sort((a, b) => score(b) - score(a));
    return targets[0] ? targets[0].uid : null;
  }

  // ------------------------------------------------ mulligan and substitutions
  /** Keeps the hand with at least 2 cheap players (cost 3 or less). */
  async mulligan(g: Game, side: Side, next: number): Promise<boolean> {
    const cheap = g.sides[side].hand.filter((c) => g.card(c).type === 'player' && g.card(c).cost <= 3).length;
    return next >= 6 && cheap < 2;
  }
  async scry(g: Game, _side: Side, top: CardInstance): Promise<boolean> {
    return g.card(top).cost >= 4;
  }
  /** Takes off booked players (to avoid a red card) and players out of position. */
  async substitutions(g: Game, side: Side, max: number): Promise<number[]> {
    const out = g.allUnits(side).filter((u) => u.yellow || NATURAL_LINE[g.playerCard(u).position] !== u.line);
    return out.slice(0, max).map((u) => u.uid);
  }

  /** Risk that the opponent turns the duel around with a Quick play. */
  private threat(g: Game, side: Side): number {
    const O = g.sides[other(side)];
    const cards = O.hand.length;
    return O.momentum >= 1 && cards >= 2 ? 1.2 : O.momentum >= 1 && cards ? 0.6 : 0;
  }

  private value(g: Game, side: Side, o: ActionPreview, margin: number): number {
    const z = g.ball.zone;
    const p = sigmoid((margin - 0.5 - this.threat(g, side)) * 1.3);
    const lose = z === 0 ? 4 : z === 1 ? 3 : 2;
    switch (o.type) {
      case 'shot':
      case 'freeKick':
      case 'penalty':
        return p * 12 - (1 - p) * 2;
      case 'cross':
      case 'cornerCross':
      case 'freeKickCross':
        return p * 6 - (1 - p) * 2;
      case 'longBall':
        return p * 5 - (1 - p) * lose;
      case 'pass':
        return p * (z === 2 ? 5 : 3) - (1 - p) * lose;
      case 'dribble':
        return p * (z === 2 ? 5.5 : 3.5) - (1 - p) * lose;
      case 'press':
        return p * 4 - (1 - p) * 0.5;
      default:
        return 0;
    }
  }

  private async play(g: Game, side: Side): Promise<void> {
    const S = g.sides[side];
    for (let guard = 0; guard < 30 && !g.over; guard++) {
      // useful abilities before acting
      for (const { unit, ability } of g.usableAbilities(side)) {
        if (g.ball.owner !== side) break;
        if (ability.id === 'bicycleKick' && g.ball.zone === 3 && unit.line === 'ATT' && !unit.exhausted)
          g.useAbility(side, unit.uid, ability.id);
        if (
          ability.id === 'throughBall' &&
          g.ball.zone <= 1 &&
          unit.line === 'MID' &&
          !unit.exhausted &&
          S.momentum >= 2
        )
          g.useAbility(side, unit.uid, ability.id);
      }
      const opts = g.legalActions(side);
      if (!opts.length) return;
      let best: (ActionPreview & { tech: number | null }) | null = null;
      let bv = -Infinity;
      for (const o of opts) {
        let margin = o.atk - o.def;
        let tech: number | null = null;
        const top = [...o.techs].sort((a, b) => b.cost - a.cost)[0];
        if (top && (margin <= 1 || o.type === 'shot')) {
          margin += 3;
          tech = top.uid;
        }
        let v = this.value(g, side, o, margin);
        if (this.level === 0) v += (g.rand() - 0.5) * 3;
        if (v > bv) {
          bv = v;
          best = { ...o, tech };
        }
      }
      if (!best) return;
      // if nothing is worth it, end the turn keeping the ball
      const mustAct = SET_PIECES.includes(best.type);
      if (bv < 0.3 && !mustAct) return;
      await this.wait(g);
      const r = await g.act(side, { type: best.type, actor: best.actor, tech: best.tech });
      if (!r) return;
      if (g.turnOver) return;
    }
  }

  // ------------------------------------------------------ responses
  async respond(g: Game, side: Side, d: Duel, options: number[]): Promise<number | null> {
    const S = g.sides[side];
    const role = side === d.atkSide ? 'attack' : 'defense';
    const now = g.totals(d);
    const winning = role === 'attack' ? now.atk > now.def : now.atk <= now.def;
    const quickOf = (uid: number) => {
      const inst = S.hand.find((c) => c.uid === uid);
      const cd = inst ? g.card(inst) : null;
      return cd && cd.type === 'quick' ? cd : null;
    };
    if (winning) {
      // already winning: still worth injuring the attacker if there is Momentum to spare
      const hurt = options.find((uid) => {
        const cd = quickOf(uid);
        return !!cd && !!cd.quick.injures && S.momentum >= cd.cost;
      });
      if (hurt && !d.injureIfLose && d.atkUnit && g.card(d.atkUnit).cost >= 2) {
        await this.wait(g);
        return hurt;
      }
      return null;
    }
    let best: number | null = null;
    let bestGain = 0;
    for (const uid of options) {
      const cd = quickOf(uid);
      if (!cd) continue;
      // simulate the card on a copy of the duel
      const sim: Duel = { ...d, atkMods: [...d.atkMods], defMods: [...d.defMods] };
      cd.quick.apply(g, sim, side);
      const tt = g.totals(sim);
      let flips: boolean;
      if (sim.offside) flips = role === 'defense';
      else if (sim.autoWin) flips = role === 'attack';
      else flips = role === 'attack' ? tt.atk > tt.def : tt.atk <= tt.def;
      if (!flips) continue;
      let gain = 10 - cd.cost;
      if (cd.quick.subtype === 'foul') gain -= d.zone >= 2 ? 8 : 2; // gives away a free kick
      if (['shot', 'header', 'penalty'].includes(d.kind)) gain += 6;
      if (gain > bestGain) {
        bestGain = gain;
        best = uid;
      }
    }
    if (best && this.level === 0 && g.rand() < 0.35) return null;
    if (best) await this.wait(g);
    return best;
  }
}
