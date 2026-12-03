<!-- A coach's deck list (from the menu). -->
<script lang="ts">
  import { COACHES } from '../../../game/cards/catalog';
  import { cardName, t } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import { printedTypeLine } from '../../text';
  import Card from '../cards/Card.svelte';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';

  let { coachId }: { coachId: string } = $props();
  const co = $derived(COACHES[coachId]);
  const ids = $derived([coachId, ...Object.keys(co.deck)]);
</script>

<Overlay>
  <div class="dialog wide">
    <CloseButton />
    <h3>{t('ui.modal.deckTitle', { coach: cardName(coachId) })}</h3>
    <p class="muted">{t('ui.modal.deckText', { line: printedTypeLine(co) })}</p>
    <div class="card-grid deck-grid">
      {#each ids as id (id)}
        <div class="deck-item">
          <Card
            cardId={id}
            role="button"
            tabindex={-1}
            onclick={() => openModal({ kind: 'show', id })}
            onkeydown={() => {}}
          />
          {#if co.deck[id]}<span class="count">×{co.deck[id]}</span>{:else}<span class="count coach">DT</span>{/if}
        </div>
      {/each}
    </div>
  </div>
</Overlay>
