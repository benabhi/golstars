<!-- Match screen: top bar, both mats, the pitch, the side panel, your hand and the result toast. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { lock } from '../../state/interaction.svelte';
  import { ui, view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import Board from './Board.svelte';
  import Hand from './Hand.svelte';
  import Hud from './Hud.svelte';
  import Mat from './Mat.svelte';
  import SidePanel from './SidePanel.svelte';

  let { g, dialogOpen }: { g: Game; dialogOpen: boolean } = $props();

  const s = $derived.by(() => {
    void view.frame;
    return { turn: g.over ? '' : g.turnSide || '', toast: ui.toast ? { ...ui.toast } : null };
  });
</script>

<div class={['game', lock.busy > 0 && 'locked', dialogOpen && 'paused']} data-turn={s.turn || undefined}>
  <Hud {g} />
  <Mat {g} side="B" />
  <Board {g} />
  <Mat {g} side="A" />
  <SidePanel {g} />
  <Hand {g} />
  {#if s.toast}
    <div
      class="toast"
      style="--tc:{s.toast.side ? TEAM[s.toast.side].color : 'var(--gold)'}"
      data-fid="toast-{s.toast.n}"
    >
      {s.toast.text}
    </div>
  {/if}
</div>
