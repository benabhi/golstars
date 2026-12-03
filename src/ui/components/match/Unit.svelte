<!-- A player on the pitch: art, name, the two stats that matter in its line, states and the ball. -->
<script lang="ts">
  import { STYLE_COLORS } from '../../../game/cards/catalog';
  import type { Game } from '../../../game/engine';
  import type { Unit } from '../../../game/types';
  import { cardName } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import { guarded } from '../../state/interaction.svelte';
  import { view } from '../../state/session.svelte';
  import { artUrl } from '../../text';
  import { statusList, unitStats } from '../../view/match';
  import Flag from '../cards/Flag.svelte';
  import Ball from './Ball.svelte';

  let { g, unit, dropOk = false }: { g: Game; unit: Unit; dropOk?: boolean } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const c = g.playerCard(unit);
    const d = g.duel;
    const inDuel = !!d && (d.atkUnit?.uid === unit.uid || d.defender?.uid === unit.uid);
    return {
      c,
      name: cardName(unit.cardId),
      exhausted: unit.exhausted,
      carrier: g.carrier?.uid === unit.uid,
      duelClass: inDuel ? (unit.owner === 'A' ? 'actor' : 'foe') : '',
      stats: unitStats(g, unit),
      badges: statusList(g, unit),
      ballOwner: g.ball.owner,
    };
  });
</script>

<button
  class={['unit', s.exhausted && 'exhausted', s.carrier && 'carrier', s.duelClass, dropOk && 'drop-ok']}
  style="--sc:{STYLE_COLORS[s.c.style]}"
  data-uid={unit.uid}
  data-fid={unit.uid}
  data-cid={unit.cardId}
  data-own={unit.owner}
  aria-label={s.name}
  onclick={guarded(() => openModal({ kind: 'unit', uid: unit.uid }))}
>
  <div class="unit-art">
    <img src={artUrl(s.c.art)} style:object-position={s.c.artPos || '50% 30%'} alt="" draggable="false" />
    <div class="name">{s.name}</div>
    <div class="stats-bar">
      {#each s.stats as st (st.stat)}
        <span data-tip={st.tip || undefined}>{st.label}<b class={st.cls}>{st.v}</b></span>
      {/each}
    </div>
  </div>
  {#if s.c.nation}<Flag nation={s.c.nation} />{/if}
  {#if s.c.bio}<span class="unit-number">{s.c.bio.number}</span>{/if}
  <div class="badges">
    {#each s.badges as b (b.kind)}<span class="chip {b.kind}" data-tip={b.tip}>{b.label}</span>{/each}
  </div>
  {#if s.carrier}<Ball owner={s.ballOwner} />{/if}
</button>
