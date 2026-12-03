<!-- Mini card (tactics, conditions, piles). data-fid lets the card fly between places. -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { CARDS, STYLE_COLORS } from '../../../game/cards/catalog';
  import type { CardInstance } from '../../../game/types';
  import { cardName } from '../../../i18n';
  import { artUrl } from '../../text';
  import Pentagon from './Pentagon.svelte';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    inst: CardInstance;
  }
  let { inst, ...rest }: Props = $props();
  const c = $derived(CARDS[inst.cardId]);
</script>

<div
  {...rest}
  class="mini"
  style="--sc:{STYLE_COLORS[c.style]}"
  data-fid={inst.uid}
  data-cid={inst.cardId}
  data-own={inst.owner}
>
  <img src={artUrl(c.art)} style:object-position={c.artPos || '50% 30%'} alt="" draggable="false" />
  <Pentagon value={c.cost} size="sm" />
  <div class="name">{cardName(inst.cardId)}</div>
</div>
