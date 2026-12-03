import { describe, expect, it } from 'vitest';
import { CARDS, CARD_NUMBER, COACHES } from '../src/game/cards/catalog';
import { checkDeck } from '../src/game/cards/decks';
import { messages } from '../src/i18n';

describe('card catalog', () => {
  it.each(Object.keys(COACHES))('deck of %s follows the construction rules', (id) => {
    expect(checkDeck(id)).toEqual([]);
  });

  it('every card has printed text in the reference locale', () => {
    const texts = messages().cards;
    for (const id of Object.keys(CARDS)) {
      expect(texts[id]?.name, id).toBeTruthy();
      const c = CARDS[id];
      if (c.type !== 'player') expect(texts[id]?.text, id).toBeTruthy();
      if (c.type === 'player')
        for (const a of c.abilities ?? []) expect(texts[id]?.abilities?.[a.id]?.name, `${id}.${a.id}`).toBeTruthy();
    }
  });

  it('keeps the printed collector numbers', () => {
    expect(CARD_NUMBER.leo).toBe('001');
    expect(CARD_NUMBER.meteorShot).toBe('019');
    expect(CARD_NUMBER.castro).toBe('048');
  });
});
