<!-- Small nationality flag (players on the pitch). -->
<script lang="ts">
  import { FLAGS } from '../../../game/nations';
  import { nationName } from '../../../i18n';

  let { nation, class: cls = 'unit-flag' }: { nation: string; class?: string } = $props();
</script>

{#if FLAGS[nation]}
  <svg class={cls} viewBox="0 0 30 20" preserveAspectRatio="none" role="img" aria-label={nationName(nation)}>
    <title>{nationName(nation)}</title>{@html FLAGS[nation]}
  </svg>
{/if}
