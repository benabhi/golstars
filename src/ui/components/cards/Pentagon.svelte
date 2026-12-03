<!-- Momentum pentagon with a number. -->
<script lang="ts">
  let { value, size = '' }: { value: number | string; size?: '' | 'sm' | 'lg' } = $props();
</script>

<span class="pent {size}"><span>{value}</span></span>
