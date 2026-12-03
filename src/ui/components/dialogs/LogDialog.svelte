<!-- Play-by-play in a dialog (portrait layout, where the side panel has no room for it). -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { t } from '../../../i18n';
  import Log from '../match/Log.svelte';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';

  let { g }: { g: Game } = $props();
</script>

<Overlay>
  <div class="dialog log-dialog">
    <CloseButton />
    <h3>{t('ui.panel.log')}</h3>
    <Log {g} limit={120} />
  </div>
</Overlay>
