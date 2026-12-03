<!--
  A card in a dialog with a magnifier button that shows it big, on its own. Closing the
  big view goes back to the dialog it was opened from. With `whole`, a click anywhere on
  the card zooms too (opening hand).
-->
<script lang="ts">
  import { t } from '../../../i18n';
  import { zoomCard } from '../../state/actions';
  import Card, { type LiveStats } from '../cards/Card.svelte';

  let {
    cardId,
    live = null,
    whole = false,
    ...rest
  }: { cardId: string; live?: LiveStats | null; whole?: boolean; [key: `data-${string}`]: string } = $props();

  function zoom(e: MouseEvent) {
    e.stopPropagation();
    zoomCard(cardId, live);
  }
</script>

<div class={['zoom-wrap', whole && 'whole']}>
  <Card {cardId} {live} {...rest} onclick={whole ? zoom : undefined} />
  <button class="zoom-button" aria-label={t('ui.modal.zoom')} title={t('ui.modal.zoom')} onclick={zoom}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" />
    </svg>
  </button>
</div>
