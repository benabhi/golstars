<!-- Questions outside your turn: opening hand (mulligan), top card of the deck, substitutions. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { t } from '../../../i18n';
  import type { Question } from '../../state/human';
  import { answerAsk, toggleSubstitution } from '../../state/actions';
  import { view } from '../../state/session.svelte';
  import { lineName, liveStats } from '../../view/match';
  import Card from '../cards/Card.svelte';
  import Overlay from './Overlay.svelte';
  import ZoomCard from './ZoomCard.svelte';

  let { g, q }: { g: Game; q: Question } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const S = g.sides.A;
    return {
      hand: S.hand.map((c) => ({ ...c })),
      fewCheap:
        S.hand.filter((c) => {
          const cd = g.card(c);
          return cd.type === 'player' && cd.cost <= 3;
        }).length < 2,
      units: g
        .allUnits('A')
        .map((u) => ({ uid: u.uid, cardId: u.cardId, line: u.line, yellow: !!u.yellow, live: liveStats(g, u) })),
      selected: q.kind === 'substitutions' ? [...q.selected] : [],
    };
  });
</script>

<Overlay closable={false}>
  {#if q.kind === 'mulligan'}
    <div class="dialog wide ask">
      <h3>{t('ui.ask.openingHand')}</h3>
      <p class="muted">
        {t('ui.ask.mulliganText', { next: q.next })}
        {#if s.fewCheap}<b class="warning">{t('ui.ask.fewCheap')}</b>{/if}
      </p>
      <div class="card-grid hand-grid">
        {#each s.hand as c (c.uid)}<ZoomCard cardId={c.cardId} data-cid={c.cardId} whole />{/each}
      </div>
      <div class="button-row">
        <button class="btn-big" onclick={() => answerAsk(false)}>{t('ui.ask.keep')}</button>
        <button class="btn-big secondary" onclick={() => answerAsk(true)}>
          {t('ui.ask.mulligan', { next: q.next })}
        </button>
      </div>
    </div>
  {:else if q.kind === 'scry'}
    <div class="dialog row ask">
      <ZoomCard cardId={q.top.cardId} />
      <div class="dialog-body">
        <h3>{t('ui.ask.topCard')}</h3>
        <p class="muted">{t('ui.ask.topCardText')}</p>
        <button class="btn-big" onclick={() => answerAsk(false)}>{t('ui.ask.keepTop')}</button>
        <button class="btn-big secondary" onclick={() => answerAsk(true)}>{t('ui.ask.sendBottom')}</button>
      </div>
    </div>
  {:else}
    {@const n = s.selected.length}
    <div class="dialog wide ask">
      <h3>{q.max === 2 ? t('ui.ask.halftimeSubs') : t('ui.ask.extraTimeSub')}</h3>
      <p class="muted">
        {t('ui.ask.subsText', { count: q.max === 2 ? t('ui.ask.twoPlayers') : t('ui.ask.onePlayer') })}
      </p>
      <div class="card-grid sub-grid">
        {#each s.units as u (u.uid)}
          {@const on = s.selected.includes(u.uid)}
          <div
            class={['sub', on && 'on']}
            role="button"
            tabindex="0"
            onclick={() => toggleSubstitution(u.uid)}
            onkeydown={(e) => e.key === 'Enter' && toggleSubstitution(u.uid)}
          >
            <Card cardId={u.cardId} live={u.live} />
            <span class="sub-tag">{lineName(u.line)}{u.yellow ? t('ui.ask.withYellow') : ''}</span>
            {#if on}<span class="sub-out">{t('ui.ask.goesOut')}</span>{/if}
          </div>
        {/each}
      </div>
      <div class="button-row">
        <button class="btn-big" disabled={!n} onclick={() => answerAsk('subs')}>
          {n === 1 ? t('ui.ask.confirmOne') : t('ui.ask.confirmMany', { n })}
        </button>
        <button class="btn-big secondary" onclick={() => answerAsk('none')}>{t('ui.ask.noSubs')}</button>
      </div>
    </div>
  {/if}
</Overlay>
