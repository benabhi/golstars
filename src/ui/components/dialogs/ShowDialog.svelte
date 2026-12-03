<!-- A card shown big. Click anywhere or press Esc to close. -->
<script lang="ts">
  import { t } from '../../../i18n';
  import Card, { type LiveStats } from '../cards/Card.svelte';
  import Overlay from './Overlay.svelte';

  let { cardId, live = null }: { cardId: string; live?: LiveStats | null } = $props();
</script>

<Overlay class="show-overlay">
  <div class="show-card">
    <Card {cardId} {live} />
    <div class="show-hint">{t('ui.modal.showHint')}</div>
  </div>
</Overlay>
