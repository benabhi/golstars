<!-- Contents of a pile: deck (count only), bench (discards and injured) or sent-off players. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import type { Side } from '../../../game/types';
  import { t } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import Card from '../cards/Card.svelte';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';

  let { g, side, which }: { g: Game; side: Side; which: 'deck' | 'bench' | 'sentOff' } = $props();
  const S = $derived(g.sides[side]);
  const cards = $derived(which === 'deck' ? [] : [...S[which]].reverse());
  const count = $derived(which === 'deck' ? S.deck.length : cards.length);
</script>

<Overlay>
  <div class="dialog wide">
    <CloseButton />
    <h3>{t(`ui.modal.pileNames.${which}`)} · {S.name} ({count})</h3>
    <p class="muted">{t(`ui.modal.pileTexts.${which}`)}</p>
    {#if cards.length}
      <div class="card-grid">
        {#each cards as c (c.uid)}
          {#if c.injured}
            <div class="injured-wrap">
              <Card
                cardId={c.cardId}
                role="button"
                tabindex={-1}
                onclick={() => openModal({ kind: 'show', id: c.cardId })}
                onkeydown={() => {}}
              />
              <span class="injured-tag">{t('ui.modal.injured')}</span>
            </div>
          {:else}
            <Card
              cardId={c.cardId}
              role="button"
              tabindex={-1}
              onclick={() => openModal({ kind: 'show', id: c.cardId })}
              onkeydown={() => {}}
            />
          {/if}
        {/each}
      </div>
    {:else if which !== 'deck'}
      <p>{t('ui.modal.pileEmpty')}</p>
    {/if}
  </div>
</Overlay>
