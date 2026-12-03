<!--
  The pitch, seen from the side: your goal on the left, three columns (your Defence / their
  Attack, the Midfield, your Attack / their Defence) and their goal on the right. Each column
  has their half on top and yours below. Also the side rail, the ball and the duel overlay.
-->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import type { Line, PitchZone, Side } from '../../../game/types';
  import { cardName, cardText, html, t } from '../../../i18n';
  import { ui, view } from '../../state/session.svelte';
  import { ballColumn, dropTargets } from '../../view/match';
  import Ball from './Ball.svelte';
  import DuelOverlay from './DuelOverlay.svelte';
  import UnitView from './Unit.svelte';

  let { g }: { g: Game } = $props();

  /** Column, rival line on top, your line below. */
  const COLUMNS: { zone: PitchZone; opp: Line; me: Line }[] = [
    { zone: 'z0', opp: 'ATT', me: 'DEF' },
    { zone: 'z1', opp: 'MID', me: 'MID' },
    { zone: 'z2', opp: 'DEF', me: 'ATT' },
  ];

  const s = $derived.by(() => {
    void view.frame;
    const col = ballColumn(g);
    const carried = !!(g.carrier && g.findUnit(g.carrier.uid));
    const terrain = g.conditions.terrain;
    return {
      turn: g.over ? null : g.turnSide,
      ballCol: carried ? null : col,
      ballOwner: g.ball.owner,
      units: (side: Side, line: Line) => g.lineUnits(side, line).slice(),
      terrainZone: terrain ? g.terrainZone : null,
      terrain: terrain
        ? {
            id: terrain.cardId,
            name: cardName(terrain.cardId),
            tip: t('ui.conditions.terrainTip', {
              card: cardName(terrain.cardId),
              owner: terrain.owner === 'A' ? t('ui.conditions.yours') : t('ui.conditions.rivals'),
              text: cardText(terrain.cardId).text ?? '',
            }),
          }
        : null,
      duel: g.duel && g.duel.atkSide ? g.duel : null,
      drops: dropTargets(g, ui.dragUid),
    };
  });
</script>

{#snippet lineUnits(side: Side, line: Line)}
  {@const list = s.units(side, line)}
  {#each list as u (u.uid)}
    <UnitView {g} unit={u} dropOk={side === 'A' && !!s.drops?.units.has(u.uid)} />
  {:else}
    <span class="empty-line">{@html html('ui.board.emptyLine')}</span>
  {/each}
{/snippet}

<div class="board">
  <div class="rail">
    <div class={['side-label opp', s.turn === 'B' && 'on']}>
      <!-- eslint-disable-next-line svelte/no-useless-mustaches -- keeps the space before the tag -->
      {t('ui.board.rival')}{#if s.turn === 'B'}{' '}<small>{t('ui.board.rivalPlays')}</small>{/if}
    </div>
    <div class={['side-label me', s.turn === 'A' && 'on']}>
      {t('ui.board.you')} <small>{s.turn === 'A' ? t('ui.board.yourTurn') : t('ui.board.yourSide')}</small>
    </div>
  </div>
  <div class={['pitch', s.drops?.pitch && 'drop-ok']}>
    <i class="marking halfway"></i><i class="marking circle"></i><i class="marking spot"></i><i class="marking box-left"
    ></i><i class="marking box-right"></i><i class="marking six-left"></i><i class="marking six-right"></i>
    <div class={['column goal', s.drops?.lines.has('GK') && 'drop-ok']} data-line="GK" data-side="A">
      <span class="tag a">{t('ui.board.yourGoal')}</span>
      {@render lineUnits('A', 'GK')}
      {#if s.ballCol === 'goalA'}<Ball owner={s.ballOwner} />{/if}
    </div>
    {#each COLUMNS as col (col.zone)}
      {@const onTerrain = s.terrainZone === col.zone}
      <div class={['column field', onTerrain && 'terrain', s.drops?.zones && 'drop-ok']} data-col={col.zone}>
        {#if onTerrain && s.terrain}
          <i class="terrain-fx"></i>
          <span class="terrain-tag" data-cid={s.terrain.id} data-tip={s.terrain.tip}>{s.terrain.name}</span>
        {/if}
        <div class="half opp">
          <span class="tag">{t(`ui.board.zones.${col.zone}.opp`)}</span>
          {@render lineUnits('B', col.opp)}
          {#if s.ballOwner === 'B' && s.ballCol === col.zone}<Ball owner="B" />{/if}
        </div>
        <div class={['half me', s.drops?.lines.has(col.me) && 'drop-ok']} data-line={col.me} data-side="A">
          <span class="tag">{t(`ui.board.zones.${col.zone}.me`)}</span>
          {@render lineUnits('A', col.me)}
          {#if s.ballOwner === 'A' && s.ballCol === col.zone}<Ball owner="A" />{/if}
        </div>
      </div>
    {/each}
    <div class="column goal">
      <span class="tag b">{t('ui.board.theirGoal')}</span>
      {@render lineUnits('B', 'GK')}
      {#if s.ballCol === 'goalB'}<Ball owner={s.ballOwner} />{/if}
    </div>
    {#if s.duel}<DuelOverlay {g} duel={s.duel} />{/if}
  </div>
</div>
