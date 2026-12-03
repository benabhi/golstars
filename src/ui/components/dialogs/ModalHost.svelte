<!-- Shows the dialog that applies now (see view/dialogs.ts). -->
<script lang="ts">
  import { view } from '../../state/session.svelte';
  import { activeDialog } from '../../view/dialogs';
  import AskDialog from './AskDialog.svelte';
  import DeckDialog from './DeckDialog.svelte';
  import FinalDialog from './FinalDialog.svelte';
  import HandCardDialog from './HandCardDialog.svelte';
  import HelpDialog from '../help/HelpDialog.svelte';
  import LogDialog from './LogDialog.svelte';
  import PileDialog from './PileDialog.svelte';
  import ResponseDialog from './ResponseDialog.svelte';
  import ShowDialog from './ShowDialog.svelte';
  import UnitDialog from './UnitDialog.svelte';
  import VersusDialog from './VersusDialog.svelte';

  const d = $derived(activeDialog(view.frame.g));
</script>

{#if d?.kind === 'versus'}
  <VersusDialog g={d.g} v={d.v} />
{:else if d?.kind === 'response'}
  <ResponseDialog g={d.g} duel={d.wait.duel} options={d.wait.options} />
{:else if d?.kind === 'ask'}
  <AskDialog g={d.g} q={d.q} />
{:else if d?.kind === 'hand'}
  <HandCardDialog g={d.g} inst={d.inst} />
{:else if d?.kind === 'menu'}
  {#if d.m.kind === 'help'}
    <HelpDialog />
  {:else if d.m.kind === 'show'}
    <ShowDialog cardId={d.m.id} live={d.m.live} />
  {:else}
    <DeckDialog coachId={d.m.id} />
  {/if}
{:else if d?.kind === 'game'}
  {#if d.m.kind === 'final'}
    <FinalDialog g={d.g} />
  {:else if d.m.kind === 'pile'}
    <PileDialog g={d.g} side={d.m.side} which={d.m.which} />
  {:else if d.m.kind === 'unit'}
    <UnitDialog g={d.g} uid={d.m.uid} />
  {:else}
    <LogDialog g={d.g} />
  {/if}
{/if}
