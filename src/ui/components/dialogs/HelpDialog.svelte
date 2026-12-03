<!-- Quick rules reference. -->
<script lang="ts">
  import { html, messages } from '../../../i18n';
  import { pentagon } from '../../text';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';

  const help = $derived(messages().help);
  const tables = $derived([help.turn, help.shortcuts, help.zones, help.actions]);
</script>

<Overlay>
  <div class="dialog reference">
    <CloseButton />
    <h3>{help.title}</h3>
    {#each tables as table, i (i)}
      <table>
        <tbody>
          <tr><th>{table.head[0]}</th><th>{table.head[1]}</th></tr>
          {#each table.rows as row, j (j)}<tr><td>{row[0]}</td><td>{row[1]}</td></tr>{/each}
        </tbody>
      </table>
    {/each}
    <table>
      <tbody>
        <tr><th>{help.markers.head[0]}</th><th>{help.markers.head[1]}</th></tr>
        {#each help.markers.rows as row, j (j)}
          <tr>
            <td>
              {#if row.chip === 'stats'}
                <b class="up-color">5</b> <b class="down-color">3</b>
              {:else}
                <span class="chip {row.chip}">{row.label}</span>
              {/if}
            </td>
            <td>{row.text}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <table>
      <tbody>
        <tr><th>{help.match.head[0]}</th><th>{help.match.head[1]}</th></tr>
        {#each help.match.rows as row, j (j)}<tr><td>{row[0]}</td><td>{row[1]}</td></tr>{/each}
      </tbody>
    </table>
    <p>{@html html('help.footer', { momentum: pentagon(1) })}</p>
  </div>
</Overlay>
