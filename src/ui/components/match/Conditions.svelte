<!-- Shared conditions in play (stadium, weather, terrain), in the top bar. -->
<script lang="ts">
  import { CARDS } from '../../../game/cards/catalog';
  import type { Game } from '../../../game/engine';
  import type { ConditionKind } from '../../../game/types';
  import { cardName, cardText, t } from '../../../i18n';
  import { openModal } from '../../state/actions';
  import { view } from '../../state/session.svelte';
  import { artUrl } from '../../text';

  let { g }: { g: Game } = $props();

  const KINDS: ConditionKind[] = ['stadium', 'weather', 'terrain'];
  const ICONS: Record<ConditionKind, string> = { stadium: '🏟', weather: '☁', terrain: '▦' };

  const slots = $derived.by(() => {
    void view.frame;
    return KINDS.map((kind) => {
      const inst = g.conditions[kind];
      const label = t(`game.conditions.${kind}`);
      if (!inst)
        return { kind, label, inst: null, tip: `${t(`ui.conditions.${kind}`)} ${t('ui.conditions.noneInPlay')}` };
      const where =
        kind === 'terrain' && g.terrainZone ? t('ui.conditions.onZone', { zone: g.zoneName(g.terrainZone, 'A') }) : '';
      const tip = t('ui.conditions.tip', {
        kind: label,
        owner: inst.owner === 'A' ? t('ui.conditions.yours') : t('ui.conditions.rivals'),
        where,
        text: cardText(inst.cardId).text ?? '',
      });
      return { kind, label, inst: { ...inst }, tip };
    });
  });
</script>

<div class="conditions">
  {#each slots as slot (slot.kind)}
    {#if slot.inst}
      {@const c = CARDS[slot.inst.cardId]}
      <div
        class="cond-slot"
        role="button"
        tabindex="-1"
        data-cid={slot.inst.cardId}
        data-fid={slot.inst.uid}
        data-own={slot.inst.owner}
        data-tip={slot.tip}
        onclick={() => openModal({ kind: 'show', id: slot.inst!.cardId })}
        onkeydown={() => {}}
      >
        <img src={artUrl(c.art)} style:object-position={c.artPos || '50% 50%'} alt="" />
        <div><small>{slot.label}</small><b>{cardName(slot.inst.cardId)}</b></div>
      </div>
    {:else}
      <div class="cond-slot none" data-tip={slot.tip}>
        <span class="icon">{ICONS[slot.kind]}</span>
        <div><small>{slot.label}</small><b>—</b></div>
      </div>
    {/if}
  {/each}
</div>
