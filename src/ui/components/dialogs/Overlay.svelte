<!-- Dark backdrop for dialogs. When `closable`, a click outside the dialog closes it. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { closeModal } from '../../state/actions';

  let {
    closable = true,
    class: cls = '',
    children,
  }: { closable?: boolean; class?: string; children: Snippet } = $props();

  function onclick(e: MouseEvent) {
    if (!closable) return;
    // only clicks on the backdrop itself, or anywhere when there is no dialog box (big card viewer)
    const box = (e.target as Element).closest('.dialog');
    if (!box) closeModal();
  }
</script>

<div class={['overlay', cls]} role="presentation" {onclick}>
  {@render children()}
</div>
