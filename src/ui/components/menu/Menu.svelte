<!-- Main menu: coach, match mode, AI level and tips. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { CARDS, COACHES, STYLE_COLORS } from '../../../game/cards/catalog';
  import type { MatchMode } from '../../../game/types';
  import { cardName, cardText, t } from '../../../i18n';
  import { openModal, pickCoach, setLevel, setMode, startGame, toggleTips } from '../../state/actions';
  import { ui, view } from '../../state/session.svelte';
  import { artUrl, iconUrl } from '../../text';
  import Card from '../cards/Card.svelte';
  import SoundButtons from '../SoundButtons.svelte';

  const MODES: MatchMode[] = ['friendly', 'knockout', 'cup'];
  const FAN = ['leo', 'marco', 'meteorShot', 'ruiz', 'kessler'].filter((id) => CARDS[id]);

  // deterministic "random" sparks rising behind the menu
  const sparks = Array.from({ length: 26 }, (_, i) => {
    const r = (n: number) => (((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1;
    return `left:${(r(1) * 100).toFixed(1)}%;--sz:${(2 + r(2) * 4).toFixed(1)}px;--c:${r(3) > 0.5 ? '#ffd76a' : '#cfe0ff'};--d:${(9 + r(4) * 9).toFixed(1)}s;--dl:${(-r(5) * 18).toFixed(1)}s;--dx:${((r(6) - 0.5) * 160).toFixed(0)}px`;
  });

  // re-read the plain UI state on every frame
  const s = $derived.by(() => {
    void view.frame;
    return { coach: ui.coach, mode: ui.mode, level: ui.level, tips: ui.tips };
  });
  // the entrance animation plays when the menu opens (not on every redraw)
  let entering = $state(!ui.menuShown);
  ui.menuShown = true;

  onMount(() => {
    if (!entering) return;
    const timer = setTimeout(() => (entering = false), 2600);
    return () => clearTimeout(timer);
  });
</script>

<div class={['menu', entering && 'enter']}>
  {#each sparks as style, i (i)}<i class="spark" {style}></i>{/each}
  <div class="menu-top">
    <SoundButtons />
    <button class="top-btn" onclick={() => openModal({ kind: 'help' })}>{t('ui.menu.rules')}</button>
  </div>
  <div class="menu-hero">
    <div class="logo"><img class="logo-icon" src={iconUrl} alt="" />{t('ui.appName')}</div>
    <div class="tagline">{t('ui.tagline')}</div>
    <div class="fan">
      {#each FAN as id, i (id)}
        {@const k = i - (FAN.length - 1) / 2}
        <div
          class="fan-card"
          style="--i:{i};--r:{k * 8}deg;--y:{k * k * 7}px;z-index:{10 - Math.abs(k)}"
          role="button"
          tabindex="0"
          onclick={() => openModal({ kind: 'show', id })}
          onkeydown={(e) => e.key === 'Enter' && openModal({ kind: 'show', id })}
        >
          <Card cardId={id} />
        </div>
      {/each}
    </div>
  </div>
  <div class="menu-panel">
    <div class="heading">{t('ui.menu.pickCoach')}</div>
    <div class="coach-options">
      {#each Object.values(COACHES) as co (co.id)}
        <button class={['coach-option', s.coach === co.id && 'on']} onclick={() => pickCoach(co.id)}>
          <span class="portrait"><img src={artUrl(co.art)} style:object-position={co.artPos} alt="" /></span>
          <b>{cardName(co.id)}</b>
          <span class="styles">
            {#each co.styles as st (st)}<i style="--c:{STYLE_COLORS[st]}">{t(`game.styles.${st}`)}</i>{/each}
          </span>
        </button>
      {/each}
    </div>
    <div class="coach-info">
      <p>{cardText(s.coach).text}</p>
      <button class="pill" onclick={() => openModal({ kind: 'deck', id: s.coach })}>{t('ui.menu.viewDeck')}</button>
    </div>
    <div class="heading">{t('ui.menu.matchMode')}</div>
    <div class="segmented">
      {#each MODES as m (m)}
        <button class={{ on: s.mode === m }} onclick={() => setMode(m)}>{t(`game.modes.${m}.name`)}</button>
      {/each}
    </div>
    <p class="mode-text">{t(`game.modes.${s.mode}.text`)}</p>
    <div class="toggles">
      <button class={['pill', s.level === 0 && 'on']} onclick={() => setLevel(0)}>{t('ui.menu.aiEasy')}</button>
      <button class={['pill', s.level === 1 && 'on']} onclick={() => setLevel(1)}>{t('ui.menu.aiNormal')}</button>
      <button class={['pill', s.tips && 'on']} onclick={toggleTips}>
        {s.tips ? t('ui.menu.tipsOn') : t('ui.menu.tipsOff')}
      </button>
    </div>
    <button class="btn-big play-btn" onclick={startGame}>{t('ui.menu.play')}</button>
    <p class="mode-text" style="text-align:center">{t('ui.menu.rivalNote')}</p>
  </div>
</div>
