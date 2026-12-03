<!--
  Full card, drawn like the printed card. `live` carries the current stats of a player on
  the pitch so that modified values show in green or red, with the reason in a tooltip.
-->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { CARDS, CARD_NUMBER, STYLE_COLORS, STYLE_COLORS_DARK } from '../../../game/cards/catalog';
  import { FLAGS } from '../../../game/nations';
  import type { Stat } from '../../../game/types';
  import { cardName, nationName, t } from '../../../i18n';
  import { artUrl, bioText, printedTypeLine, rulesHtml, statLabel, statRows } from '../../text';

  export type LiveStats = Partial<Record<Stat, { v: number; why: string[] }>>;

  interface Props extends HTMLAttributes<HTMLDivElement> {
    cardId: string;
    live?: LiveStats | null;
  }
  let { cardId, live = null, ...rest }: Props = $props();

  const c = $derived(CARDS[cardId]);
  const isCoach = $derived(c.type === 'coach');
  const vars = $derived(
    c.type === 'coach'
      ? `--sc:#f5b82e;--sc2:#a8730c;--s1:${STYLE_COLORS[c.styles[0]]};--s2:${STYLE_COLORS[c.styles[1]]}`
      : `--sc:${STYLE_COLORS[c.style]};--sc2:${STYLE_COLORS_DARK[c.style]}`,
  );
  const POSMAP_ROW = { FW: 0, MF: 1, DF: 2, GK: -1 } as const;
  const stats = $derived(
    c.type === 'player'
      ? statRows(c).map((s) => {
          const base = c.stats[s] ?? 1;
          const L = live?.[s];
          const v = L ? L.v : base;
          const tip = L && L.why.length ? `${statLabel(s)} ${base} → ${v}: ${L.why.join(', ')}` : undefined;
          return { s, v, cls: v > base ? 'up' : v < base ? 'down' : '', tip };
        })
      : [],
  );
  const typeTag = $derived(
    c.type === 'player'
      ? ''
      : c.type === 'condition'
        ? t(`game.conditionTags.${c.condition}`)
        : t(`game.typeTags.${c.type}`),
  );
</script>

<div
  {...rest}
  class={[
    'card',
    c.type !== 'player' && 'no-stats',
    c.type === 'player' && c.bio && 'has-bio',
    isCoach && 'coach-card',
    rest.class,
  ]}
  style={vars}
>
  <img class="art" src={artUrl(c.art)} style:object-position={c.artPos || '50% 30%'} alt="" draggable="false" />
  <div class="shade"></div>
  <div class="inner-frame"></div>
  <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"
  ></span>
  {#if !isCoach}
    <div class="cost"><i></i><b>{c.cost}</b></div>
  {/if}
  {#if c.type === 'player'}
    {#if c.position === 'GK'}
      <div class="posmap gk"><i></i><b>{t('game.positionsShort.GK')}</b></div>
    {:else}
      <div class="posmap">
        {#each [0, 1, 2] as row (row)}<i class={{ on: row === POSMAP_ROW[c.position] }}></i>{/each}
        <b>{t(`game.positionsShort.${c.position}`)}</b>
      </div>
    {/if}
    <div class="stats">
      {#each stats as st (st.s)}
        <div class={st.cls} data-tip={st.tip}><small>{statLabel(st.s)}</small><b>{st.v}</b></div>
      {/each}
    </div>
  {:else}
    <div class="type-tag">{typeTag}</div>
  {/if}
  <div class="banner"><span>{cardName(cardId)}</span></div>
  {#if c.type === 'player' && c.bio}
    <div class="bio"><b>#{c.bio.number}</b><span>{bioText(c.bio)}</span></div>
  {/if}
  {#if c.nation && FLAGS[c.nation]}
    <svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="none" role="img" aria-label={nationName(c.nation)}>
      <title>{nationName(c.nation)}</title>{@html FLAGS[c.nation]}
    </svg>
  {/if}
  <div class="type-line">{printedTypeLine(c)}</div>
  <div class="rules-text">{@html rulesHtml(cardId)}</div>
  <div class="footer">
    <span>
      <span class="rarity {c.rarity}"></span>{t('ui.cardFooter.set')}
      {CARD_NUMBER[cardId]}/180{c.star ? ' ★' : ''}
    </span><span>{t('ui.cardFooter.illustrator')}</span>
  </div>
</div>
