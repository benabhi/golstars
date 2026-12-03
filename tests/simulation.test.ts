// Plays full AI-vs-AI matches with fixed seeds: every match must finish, in every mode.
import { describe, expect, it } from 'vitest';
import { AIController } from '../src/game/ai';
import { COACHES } from '../src/game/cards/catalog';
import { deckFor } from '../src/game/cards/decks';
import { Game } from '../src/game/engine';
import type { MatchMode } from '../src/game/types';

const MODES: MatchMode[] = ['friendly', 'knockout', 'cup'];
const COACH_IDS = Object.keys(COACHES);
const MATCHES = 120;

describe('AI vs AI simulation', () => {
  it(`plays ${MATCHES} matches to the end`, async () => {
    const stats = { A: 0, B: 0, draw: 0, goals: 0, turns: 0 };
    const kinds: Record<string, number> = {};
    for (let i = 0; i < MATCHES; i++) {
      const g = new Game({
        controllers: { A: new AIController({ level: 1 }), B: new AIController({ level: (i % 2) as 0 | 1 }) },
        decks: { A: deckFor(COACH_IDS[i % 3]), B: deckFor(COACH_IDS[(i + 1) % 3]) },
        mode: MODES[i % 3],
        seed: 1000 + i,
      });
      await g.start();
      expect(g.over, `match ${i} did not finish`).toBe(true);
      expect(g.result).not.toBeNull();
      stats[g.result?.winner ?? 'draw']++;
      stats.goals += g.score.A + g.score.B;
      stats.turns += g.turnNo;
      for (const l of g.log) kinds[l.kind] = (kinds[l.kind] || 0) + 1;
      if (g.mode === 'friendly') expect(['final', 'draw']).toContain(g.result?.how);
      // 2 halves of 10 rounds; the cup adds 2 halves of 5 rounds of extra time
      expect(g.maxRound).toBe(g.mode === 'cup' && g.result?.how !== 'final' ? 30 : 20);
      expect(g.round).toBeLessThanOrEqual(g.maxRound);
    }
    // a match is not a goalless stalemate on average
    expect(stats.goals / MATCHES).toBeGreaterThan(0.5);
    expect(kinds.duel).toBeGreaterThan(0);
    console.log({
      ...stats,
      goalsPerGame: (stats.goals / MATCHES).toFixed(2),
      turnsPerGame: (stats.turns / MATCHES).toFixed(1),
      kinds,
    });
  }, 60_000);
});
