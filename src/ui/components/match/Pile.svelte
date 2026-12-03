<!-- A pile on the mat: deck (face down), bench or sent-off (top card face up). -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import type { Side } from '../../../game/types';
  import { t } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import { guarded } from '../../state/interaction.svelte';
  import { view } from '../../state/session.svelte';
  import MiniCard from '../cards/MiniCard.svelte';

  let { g, side, which }: { g: Game; side: Side; which: 'deck' | 'bench' | 'sentOff' } = $props();

  const LABELS = { deck: 'ui.mat.deck', bench: 'ui.mat.bench', sentOff: 'ui.mat.sentOff' } as const;
  const EMPTY = { deck: 'ui.mat.empty', bench: 'ui.mat.benchEmpty', sentOff: 'ui.mat.sentOffEmpty' } as const;

  const s = $derived.by(() => {
    void view.frame;
    const arr = g.sides[side][which];
    const top = arr[arr.length - 1];
    return { n: arr.length, top: top ? { ...top } : null };
  });
</script>

<div class="zone">
  <small>{t(LABELS[which])}</small>
  <div
    class="pile"
    role="button"
    tabindex="-1"
    data-pile="{side}-{which}"
    onclick={guarded(() => openModal({ kind: 'pile', side, which }))}
    onkeydown={() => {}}
  >
    {#if s.n > 1}<i class="stack"></i>{/if}
    {#if which === 'deck'}
      {#if s.n}<div class="card-back"></div>{:else}<div class="slot">{t(EMPTY.deck)}</div>{/if}
    {:else if s.top}
      <MiniCard inst={s.top} />
    {:else}
      <div class="slot">{t(EMPTY[which])}</div>
    {/if}
    <span class="count">{s.n}</span>
  </div>
</div>
