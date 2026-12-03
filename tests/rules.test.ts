// Rule clarifications from the Preludio playtests (starting keeper, tactics, corners, fouls).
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
  it('each side starts with a keeper from its deck in goal', () => {
    const g = newGame();
    g.placeStartingKeeper('A');
    g.placeStartingKeeper('B');
    for (const s of ['A', 'B'] as const) {
      const gk = g.goalkeeper(s);
      expect(gk).not.toBeNull();
      expect(g.sides[s].deck.some((c) => c.uid === gk?.uid)).toBe(false);
      g.turnNo = 1; // already settled when the first turn starts
      expect(g.isWarmingUp(gk!)).toBe(false);
    }
  });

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
    g.placeStartingKeeper('B');
    const gk = g.goalkeeper('B')!;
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
