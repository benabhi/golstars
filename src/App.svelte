<!-- Root: the menu or the match, plus the dialog on top. -->
<script lang="ts">
  import { ui, view } from './ui/state/session.svelte';
  import { activeDialog } from './ui/view/dialogs';
  import Menu from './ui/components/menu/Menu.svelte';
  import Match from './ui/components/match/Match.svelte';
  import ModalHost from './ui/components/dialogs/ModalHost.svelte';

  const g = $derived(view.frame.g);
  const dialogOpen = $derived.by(() => activeDialog(view.frame.g) != null);

  // the stadium background slowly zooms on the menu only
  $effect(() => {
    void view.frame;
    document.getElementById('bg')?.classList.toggle('ken-burns', ui.screen !== 'game');
  });
</script>

{#if g}
  <Match {g} {dialogOpen} />
{:else}
  <Menu />
{/if}
<ModalHost />
