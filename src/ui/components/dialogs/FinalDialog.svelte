<!-- End of the match: result, rematch, back to the menu or keep looking at the pitch. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { t } from '../../../i18n';
  import { closeModal, goToMenu, startGame } from '../../state/actions';
  import { resultText } from '../../view/match';
  import Overlay from './Overlay.svelte';

  let { g }: { g: Game } = $props();
  const winner = $derived(g.result?.winner ?? null);
</script>

<Overlay closable={false}>
  <div class="dialog final">
    <div class="logo">
      {winner === 'A' ? t('ui.result.victory') : winner === 'B' ? t('ui.result.defeat') : t('ui.result.drawTitle')}
    </div>
    <div class="final-score">{g.score.A} – {g.score.B}</div>
    <p class="muted">{resultText(g)}</p>
    <button class="btn-big" onclick={startGame}>{t('ui.panel.rematch')}</button>
    <button class="btn-big secondary" onclick={goToMenu}>{t('ui.hud.backToMenu')}</button>
    <button class="btn-big secondary" onclick={closeModal}>{t('ui.result.viewPitch')}</button>
  </div>
</Overlay>
