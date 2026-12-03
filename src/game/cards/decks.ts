// Deck lists and the deck-building rules from the rulebook.
import type { DeckList } from '../types';
import { CARDS, COACHES } from './catalog';

/** The 40-card deck of a coach. */
export function deckFor(coachId: string): DeckList {
  return { coach: coachId, cards: COACHES[coachId].deck };
}

/**
 * Validates a coach deck against the construction rules: 40 cards, only the coach's two styles
 * plus Neutral, at most 3 copies (1 for Stars) and at least one goalkeeper.
 * Returns the list of problems (empty when the deck is legal).
 */
export function checkDeck(coachId: string): string[] {
  const coach = COACHES[coachId];
  const errors: string[] = [];
  let total = 0;
  let keepers = 0;
  for (const [id, copies] of Object.entries(coach.deck)) {
    const c = CARDS[id];
    total += copies;
    if (!c) {
      errors.push(`unknown card ${id}`);
      continue;
    }
    if (c.style !== 'neutral' && !coach.styles.includes(c.style)) errors.push(`${id}: style ${c.style}`);
    if (copies > 3) errors.push(`${id}: more than 3 copies`);
    if (c.star && copies > 1) errors.push(`${id}: repeated Star`);
    if (c.type === 'player' && c.position === 'GK') keepers += copies;
  }
  if (total !== 40) errors.push(`${total} cards`);
  if (!keepers) errors.push('no goalkeeper');
  return errors;
}
