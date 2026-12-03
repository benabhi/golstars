<!-- A team's mat: crest, momentum, coach, rival hand, tactics in play and piles. -->
<script lang="ts">
  import { CARDS } from '../../../game/cards/catalog';
  import type { Game } from '../../../game/engine';
  import type { Side } from '../../../game/types';
  import { cardName, cardText, t } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import { guarded } from '../../state/interaction.svelte';
  import { view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import { artUrl } from '../../text';
  import MiniCard from '../cards/MiniCard.svelte';
  import Pile from './Pile.svelte';

  let { g, side }: { g: Game; side: Side } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const S = g.sides[side];
    const cap = Math.max(S.momentum, Math.min(g.round, 10));
    return {
      name: S.name,
      turn: g.turnSide === side && !g.over,
      momentum: S.momentum,
      cap,
      tired: !!S.tired,
      coach: S.coach,
      coachUsed: S.coachUsed,
      hand: S.hand.length,
      tactics: [0, 1, 2].map((i) => (S.tactics[i] ? { ...S.tactics[i] } : null)),
    };
  });
  const coachTip = $derived(
    s.coach
      ? t(s.coachUsed ? 'ui.mat.coachTipUsed' : 'ui.mat.coachTip', {
          coach: cardName(s.coach),
          text: cardText(s.coach).text ?? '',
        })
      : '',
  );
  const show = (id: string) => guarded(() => openModal({ kind: 'show', id }));
</script>

<div class={['mat', side === 'A' ? 'me' : 'opp', s.turn && 'turn']} style="--tcol:{TEAM[side].color}">
  <div class="who">
    <span class="crest xl" style="--tc:{TEAM[side].gradient}">{t(`ui.crest.${side}`)}</span>
    <div>
      <div class="name">
        {s.name}{#if s.turn}<span class="turn-flag">
            {side === 'A' ? t('ui.mat.yourTurn') : t('ui.mat.theirTurn')}
          </span>{/if}
      </div>
      <div class="gems" title={t('ui.mat.momentum')}>
        {#if s.cap <= 10}
          {#each { length: s.cap } as _, i (i)}<span class={['pent gem', i >= s.momentum && 'used']}>
              <span></span>
            </span>{/each}
        {/if}
        <span class="count">{s.momentum}{s.cap <= 10 ? '/' + s.cap : ''}</span>
      </div>
      {#if s.tired}<div class="tired">{t('ui.mat.tired')}</div>{/if}
    </div>
  </div>
  {#if s.coach}
    {@const co = CARDS[s.coach]}
    <div class="zone coach-zone">
      <small>{t('ui.mat.coach')}</small>
      <div
        class={['mini coach-mini', s.coachUsed && 'used']}
        role="button"
        tabindex="-1"
        data-cid={s.coach}
        data-tip={coachTip}
        onclick={show(s.coach)}
        onkeydown={() => {}}
      >
        <img src={artUrl(co.art)} style:object-position={co.artPos} alt="" draggable="false" />
        <div class="name">{cardName(s.coach)}</div>
        {#if s.coachUsed}<span class="used-tag">{t('ui.mat.used')}</span>{/if}
      </div>
    </div>
  {/if}
  {#if side === 'B'}
    <div class="zone opp-hand-zone">
      <small>{t('ui.mat.hand', { n: s.hand })}</small>
      <div class="opp-hand" data-pile="B-hand">
        {#each { length: s.hand } as _, i (i)}
          {@const k = i - (s.hand - 1) / 2}
          <div class="card-back" style="--r:{k * 5}deg;--y:{Math.abs(k) * 1.5}px"></div>
        {:else}
          <div class="slot">{t('ui.mat.noCards')}</div>
        {/each}
      </div>
    </div>
  {/if}
  <div class="spacer"></div>
  <div class="zone tactics-zone">
    <small>{t('ui.mat.tacticsInPlay')}</small>
    <div class="row">
      {#each s.tactics as tac, i (tac ? tac.uid : 'empty' + i)}
        {#if tac}
          <MiniCard inst={tac} role="button" tabindex={-1} onclick={show(tac.cardId)} onkeydown={() => {}} />
        {:else}
          <div class="slot">{t('ui.mat.tactic')}</div>
        {/if}
      {/each}
    </div>
  </div>
  <Pile {g} {side} which="deck" />
  <Pile {g} {side} which="bench" />
  <Pile {g} {side} which="sentOff" />
</div>
