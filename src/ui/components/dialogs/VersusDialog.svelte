<!--
  "VS" screen before kick-off: both coaches face each other and each side confirms it is
  ready. The computer is ready from the start, so you only press "Start match". With a
  human opponent, each player would see when the other one is ready.
-->
<script lang="ts">
  import { COACHES, STYLE_COLORS } from '../../../game/cards/catalog';
  import type { Game } from '../../../game/engine';
  import type { Side } from '../../../game/types';
  import { cardName, t } from '../../../i18n';
  import { setReady } from '../../state/actions';
  import { view, type Versus } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import Overlay from './Overlay.svelte';
  import ZoomCard from './ZoomCard.svelte';

  let { g, v }: { g: Game; v: Versus } = $props();

  const SIDES: Side[] = ['A', 'B'];
  // the local player controls side A
  const s = $derived.by(() => {
    void view.frame;
    return {
      ready: { ...v.ready },
      names: { A: g.sides.A.name, B: g.sides.B.name },
      both: v.ready.A && v.ready.B,
    };
  });
</script>

<Overlay closable={false} class="versus-overlay">
  <div class={['versus', s.both && 'go']}>
    <div class="versus-mode">{t(`game.modes.${g.mode}.name`)} · {t(`game.modes.${g.mode}.text`)}</div>
    <div class="versus-row">
      {#each SIDES as side, i (side)}
        {@const coach = COACHES[v.coaches[side]]}
        {#if i === 1}<div class="versus-vs" aria-hidden="true"><span>VS</span></div>{/if}
        <div
          class={['versus-side', side === 'A' ? 'left' : 'right', s.ready[side] && 'ready']}
          style="--team:{TEAM[side].color}"
        >
          <div class="versus-team">
            <span class="crest" style="--tc:{TEAM[side].gradient}">{t(`ui.crest.${side}`)}</span>{s.names[side]}
          </div>
          <ZoomCard cardId={coach.id} data-cid={coach.id} whole />
          <div class="versus-coach">{t('ui.versus.coach')} <b>{cardName(coach.id)}</b></div>
          <div class="styles">
            {#each coach.styles as st (st)}<i style="--c:{STYLE_COLORS[st]}">{t(`game.styles.${st}`)}</i>{/each}
          </div>
          {#if side === 'A' && !s.ready.A}
            <button class="btn-big versus-start" onclick={() => setReady('A')}>{t('ui.versus.start')}</button>
          {:else}
            <div class={['versus-state', s.ready[side] && 'on']}>
              {s.ready[side] ? t('ui.versus.ready') : t('ui.versus.waiting')}
            </div>
          {/if}
        </div>
      {/each}
    </div>
    <div class="versus-note">
      {#if s.both}
        {t('ui.versus.kickOff')}
      {:else if s.ready.B}
        {t('ui.versus.rivalReady')}
      {:else if s.ready.A}
        {t('ui.versus.waitingRival')}
      {/if}
    </div>
  </div>
</Overlay>
