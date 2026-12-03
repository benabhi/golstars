<!-- Top bar: brand, scoreboard with clock and round, shared conditions and buttons. -->
<script lang="ts">
  import SoundButtons from '../SoundButtons.svelte';
  import type { Game } from '../../../game/engine';
  import type { Side } from '../../../game/types';
  import { t } from '../../../i18n';
  import { goToMenu, openModal } from '../../state/actions';
  import { view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import { iconUrl } from '../../text';
  import { clockText, currentRound } from '../../view/match';
  import Conditions from './Conditions.svelte';

  let { g }: { g: Game } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const on = (side: Side) => g.turnSide === side && !g.over;
    return {
      names: { A: g.sides.A.name, B: g.sides.B.name },
      score: { ...g.score },
      on: { A: on('A'), B: on('B') },
      clock: clockText(g),
      round: t(g.inExtraTime() ? 'ui.hud.extraTimeRound' : 'ui.hud.round', { round: currentRound(g), max: g.maxRound }),
    };
  });
</script>

<div class="hud">
  <span class="brand"><img class="logo-icon" src={iconUrl} alt="" />{t('ui.appName')}</span>
  <div class="scorebug">
    <div class={['team a', s.on.A && 'on']}>
      {s.names.A}<span class="crest" style="--tc:{TEAM.A.gradient}">{t('ui.crest.A')}</span>
    </div>
    <div class="score">{s.score.A}</div>
    <div class="clock"><b>{s.clock}</b><small>{s.round}</small></div>
    <div class="score">{s.score.B}</div>
    <div class={['team b', s.on.B && 'on']}>
      <span class="crest" style="--tc:{TEAM.B.gradient}">{t('ui.crest.B')}</span>{s.names.B}
    </div>
  </div>
  <div class="hud-right">
    <Conditions {g} />
    <div class="top-buttons">
      <SoundButtons />
      <button class="top-btn log-button" onclick={() => openModal({ kind: 'log' })}>{t('ui.hud.log')}</button>
      <button
        class="top-btn"
        title={t('ui.hud.quickRules')}
        aria-label={t('ui.hud.quickRules')}
        onclick={() => openModal({ kind: 'help' })}
      >
        ?
      </button>
      <button class="top-btn" title={t('ui.hud.backToMenu')} onclick={goToMenu}>{t('ui.hud.menu')}</button>
    </div>
  </div>
</div>
