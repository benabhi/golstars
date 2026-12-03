// Rule clarifications from the Preludio playtests (tactics, fouls, pass receiver).
import { describe, expect, it } from 'vitest';
import { AIController } from '../src/game/ai';
import { CARDS, COACHES } from '../src/game/cards/catalog';
import { deckFor } from '../src/game/cards/decks';
import { Game } from '../src/game/engine';

const newGame = () =>
  new Game({
    controllers: { A: new AIController(), B: new AIController() },
    decks: { A: deckFor(Object.keys(COACHES)[0]), B: deckFor(Object.keys(COACHES)[1]) },
    seed: 7,
    first: 'A',
  });

describe('rule clarifications', () => {
  it('two Tactics with the same name cannot be in play', () => {
    const g = newGame();
    const tacticId = Object.values(CARDS).find((c) => c.type === 'tactic')!.id;
    const S = g.sides.A;
    S.hand = [
      { uid: 9001, cardId: tacticId, owner: 'A' },
      { uid: 9002, cardId: tacticId, owner: 'A' },
    ];
    S.momentum = 10;
    g.turnSide = 'A';
    g.phase = 'planning';
    expect(g.playCard('A', 9001)).toBe(true);
    expect(g.canPlay('A', S.hand[0]).ok).toBe(false);
  });

  it('a Tactical Foul cannot be made by the keeper', () => {
    const foul = CARDS.tacticalFoul;
    if (foul.type !== 'quick') throw new Error('tacticalFoul is a quick play');
    const g = newGame();
    const keeperId = Object.values(CARDS).find((c) => c.type === 'player' && c.position === 'GK')!.id;
    const gk = {
      uid: 9201,
      cardId: keeperId,
      owner: 'B' as const,
      line: 'GK' as const,
      exhausted: false,
      enteredTurn: 0,
      yellow: 0,
      flags: {},
    };
    const duel = { kind: 'aerial', defender: gk } as unknown as Parameters<typeof foul.quick.canPlay>[1];
    expect(foul.quick.canPlay(g, duel, 'B')).toBe(false);
  });
});

describe('pass receiver', () => {
  it('is a player of the line where the ball arrives, a Speedy one first', () => {
    const g = newGame();
    const speedyId = Object.values(CARDS).find(
      (c) => c.type === 'player' && c.position === 'FW' && c.keywords.includes('speedy'),
    )!.id;
    const plainId = Object.values(CARDS).find(
      (c) => c.type === 'player' && c.position === 'FW' && !c.keywords.includes('speedy'),
    )!.id;
    const unit = (uid: number, cardId: string) => ({
      uid,
      cardId,
      owner: 'A' as const,
      line: 'ATT' as const,
      exhausted: false,
      enteredTurn: 0,
      yellow: 0,
      flags: {},
    });
    g.sides.A.lines.ATT.push(unit(9101, plainId), unit(9102, speedyId));
    g.ball = { owner: 'A', zone: 1 };
    const d = g.buildDuel({ type: 'pass', side: 'A', actor: null });
    expect(g.passReceiver(d)?.uid).toBe(9102);
    g.sides.A.lines.ATT = [];
    expect(g.passReceiver(d)).toBeNull();
  });
});

describe('Preludio balance', () => {
  it('Bloque Alto gives an extra Press only when the ball starts in the rival Defensa', () => {
    const block = CARDS.highBlock;
    if (block.type !== 'tactic' || !block.tactic?.extraPress) throw new Error('highBlock is a tactic');
    const g = newGame();
    g.ball = { owner: 'B', zone: 0 };
    expect(block.tactic.extraPress(g, 'A')).toBe(1);
    g.ball = { owner: 'B', zone: 1 };
    expect(block.tactic.extraPress(g, 'A')).toBe(0);
  });

  it('Recuperación returns any player card from the bench', () => {
    const g = newGame();
    const S = g.sides.A;
    S.bench = [
      { uid: 9301, cardId: 'leo', owner: 'A' },
      { uid: 9302, cardId: 'nutmeg', owner: 'A' },
    ];
    S.hand = [];
    g.recoverPlayer('A');
    expect(S.hand.map((c) => c.cardId)).toEqual(['leo']);
  });

  it('only one Captain Armband on the pitch, counting both teams', () => {
    const g = newGame();
    const unit = (uid: number, owner: 'A' | 'B') => ({
      uid,
      cardId: 'rios',
      owner,
      line: 'MID' as const,
      exhausted: false,
      enteredTurn: 0,
      yellow: 0,
      flags: {},
      equipment: null as null | { uid: number; cardId: string; owner: 'A' | 'B' },
    });
    const a = unit(9401, 'A');
    const b = unit(9402, 'B');
    b.equipment = { uid: 9403, cardId: 'captainArmband', owner: 'B' };
    g.sides.A.lines.MID = [a] as never;
    g.sides.B.lines.MID = [b] as never;
    expect(g.equipTargets('A', { uid: 9404, cardId: 'captainArmband', owner: 'A' })).toEqual([]);
  });
});
