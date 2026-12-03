<!-- Hover preview, mounted in #peek (outside #app so it is zoomed on its own). -->
<script lang="ts">
  import { peek } from '../state/peek.svelte';
  import Card from './cards/Card.svelte';
  import { t } from '../../i18n';

  $effect(() => {
    const host = document.getElementById('peek');
    if (!host) return;
    host.classList.toggle('on', peek.on);
    host.style.left = peek.left;
    host.style.right = peek.right;
  });
</script>

{#if peek.cardId}
  <Card cardId={peek.cardId} live={peek.live} />
  {#if peek.lines.length || peek.statuses.length}
    <div class="peek-info">
      {#if peek.lines.length}
        <div class="title">{t('ui.peek.statsNow')}</div>
        {#each peek.lines as l (l.label)}
          <div><b>{l.label} {l.base} → <em class={l.cls}>{l.v}</em></b> {l.mods}</div>
        {/each}
      {/if}
      {#each peek.statuses as st (st.kind)}<div class="status {st.kind}">{st.tip}</div>{/each}
    </div>
  {/if}
{/if}
