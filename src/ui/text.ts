// Text helpers shared by the components: card lines, bios, stat rows and the small
// HTML snippets (momentum pentagon) that go inside translated rich text.
import { CARDS } from '../game/cards/catalog';
import type { CardDef, PlayerBio, PlayerCard, Stat } from '../game/types';
import { cardText, escapeHtml, messages, nationName, raw, t, type RawHtml } from '../i18n';

/** URL of a card illustration. BASE_URL keeps it working under any deploy path. */
export const artUrl = (art: string): string => `${import.meta.env.BASE_URL}images/art/${art}.jpg`;
export const iconUrl = `${import.meta.env.BASE_URL}images/golstars-icon.svg`;

/** Momentum pentagon as HTML, for rich text. */
export const pentagonHtml = (n: number | string, cls = ''): string =>
  `<span class="pent ${cls}"><span>${escapeHtml(n)}</span></span>`;
export const pentagon = (n: number | string, cls = 'sm'): RawHtml => raw(pentagonHtml(n, cls));

export const statLabel = (s: Stat): string => t(`game.stats.${s}`);
/** Stats printed on a player card, top to bottom. */
export const statRows = (c: PlayerCard): Stat[] =>
  c.position === 'GK'
    ? ['save', 'pass', 'dribble', 'defense', 'aerial']
    : ['shot', 'pass', 'dribble', 'defense', 'aerial'];

export function bioText(b: PlayerBio): string {
  return [
    t(`game.feet.${b.foot}`),
    b.age ? t(`game.ages.${b.age}`) : '',
    (b.heightCm / 100).toFixed(2).replace('.', ',') + ' m',
    b.weightKg ? b.weightKg + ' kg' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function subtypeOf(c: CardDef): string {
  if (c.type === 'technique') return t(`game.techniqueSubtypes.${c.technique.subtype}`);
  if (c.type === 'quick') return t(`game.quickSubtypes.${c.quick.subtype}`);
  if (c.type === 'condition') return t(`game.conditions.${c.condition}`);
  return '';
}

/** Type line printed on the card (the position is shown by the position map). */
export function printedTypeLine(c: CardDef): string {
  if (c.type === 'coach') return `${t('game.types.coach')} · ${c.styles.map((s) => t(`game.styles.${s}`)).join(' + ')}`;
  const style = t(`game.styles.${c.style}`);
  if (c.type === 'player') return `${t('game.types.player')}${c.star ? ' · ' + t('game.star') : ''} · ${style}`;
  const sub = subtypeOf(c);
  return `${t(`game.types.${c.type}`)}${sub ? ' · ' + sub : ''} · ${style}`;
}

/** Longer type line for dialogs (includes the position). */
export function fullTypeLine(c: CardDef): string {
  if (c.type !== 'player') return printedTypeLine(c);
  const style = t(`game.styles.${c.style}`);
  return `${t('game.types.player')} · ${t(`game.positions.${c.position}`)}${c.star ? ` · ${t('game.star')} ★` : ''} · ${style}`;
}

/** Rules text of a card as HTML: keywords and abilities for players, the printed text otherwise, then the flavor. */
export function rulesHtml(id: string): string {
  const c = CARDS[id];
  const txt = cardText(id);
  const parts: string[] = [];
  if (c.type === 'player') {
    for (const k of c.keywords) {
      const kw = messages().game.keywords[k];
      parts.push(`<b>${escapeHtml(kw.name)}</b> <i>(${escapeHtml(kw.text)})</i>`);
    }
    for (const a of c.abilities || []) {
      const at = txt.abilities?.[a.id];
      parts.push(`<b>${escapeHtml(at?.name)}</b> — ${pentagonHtml(a.cost, 'sm')}: ${escapeHtml(at?.text)}`);
    }
  } else parts.push(escapeHtml(txt.text));
  return parts.join('<br>') + (txt.flavor ? `<div class="flavor">“${escapeHtml(txt.flavor)}”</div>` : '');
}

/** "Brasil · #10, Zurdo · Juvenil · 1,72 m · 68 kg" style details for dialogs. */
export function nationAndBio(c: CardDef): string {
  const nation = c.nation ? ' · ' + nationName(c.nation) : '';
  const bio = c.type === 'player' && c.bio ? t('ui.modal.bioLine', { number: c.bio.number, bio: bioText(c.bio) }) : '';
  return nation + bio;
}

/** "+2 Pared · −1 Barro" */
export const modsText = (mods: { v: number; src: string }[]): string =>
  mods.map((m) => `${m.v > 0 ? '+' : ''}${m.v} ${m.src}`).join(' · ');
