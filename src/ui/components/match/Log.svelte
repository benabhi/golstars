<!-- Play-by-play, newest first. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { view } from '../../state/session.svelte';

  let { g, limit = 50 }: { g: Game; limit?: number } = $props();

  const entries = $derived.by(() => {
    void view.frame;
    return g.log.slice(0, limit).map((l) => ({ n: l.n, text: l.text, side: l.side, kind: l.kind }));
  });
</script>

<div class="log">
  {#each entries as l (l.n)}<div class="{l.side || ''} kind-{l.kind}">{l.text}</div>{/each}
</div>
