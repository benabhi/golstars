<!-- The duel being resolved, over the pitch: attacker vs defender with modifiers and totals. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import type { Duel, Side, Unit } from '../../../game/types';
  import { t } from '../../../i18n';
  import { view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import { artUrl, modsText } from '../../text';
  import { actionLabel, duelId } from '../../view/match';

  let { g, duel }: { g: Game; duel: Duel } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const tt = g.totals(duel);
    const pic = (u: Unit | null) => (u ? g.playerCard(u) : null);
    return {
      id: duelId(duel),
      title: actionLabel(duel.type),
      atk: {
        side: duel.atkSide,
        pic: pic(duel.atkUnit),
        name: g.nameOf(duel.atkUnit),
        mods: modsText(duel.atkMods),
        v: tt.atk,
      },
      def: {
        side: duel.defSide,
        pic: pic(duel.defender),
        name: duel.defender ? g.nameOf(duel.defender) : t('ui.board.restOfTeam'),
        mods: modsText(duel.defMods),
        v: tt.def,
      },
    };
  });
</script>

{#snippet portrait(side: Side, c: ReturnType<Game['playerCard']> | null)}
  <div class="portrait" style="--c:{TEAM[side].color}">
    {#if c}<img src={artUrl(c.art)} style:object-position={c.artPos || '50% 30%'} alt="" />{/if}
  </div>
{/snippet}

<div class="duel-overlay" data-fid="duel-{s.id}">
  <div class="title">{s.title}</div>
  <div class="duel-side" style="--c:{TEAM[s.atk.side].color}">
    {@render portrait(s.atk.side, s.atk.pic)}
    <div>
      <div class="name">{s.atk.name}</div>
      <div class="mods">{s.atk.mods}</div>
    </div>
    <div class="value">{s.atk.v}</div>
  </div>
  <div class="vs">{t('ui.board.vs')}</div>
  <div class="duel-side right" style="--c:{TEAM[s.def.side].color}">
    {@render portrait(s.def.side, s.def.pic)}
    <div>
      <div class="name">{s.def.name}</div>
      <div class="mods">{s.def.mods}</div>
    </div>
    <div class="value">{s.def.v}</div>
  </div>
</div>
