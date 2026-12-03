<!-- A card shown big. Click anywhere or press Esc to close. -->
<script lang="ts">
  import { t } from '../../../i18n';
  import Card from '../cards/Card.svelte';
  import Overlay from './Overlay.svelte';

  let { cardId }: { cardId: string } = $props();
</script>

<Overlay class="show-overlay">
  <div class="show-card">
    <Card {cardId} />
    <div class="show-hint">{t('ui.modal.showHint')}</div>
  </div>
</Overlay>
