<!-- A card of your hand: what it does and where you can play it now. -->
<script lang="ts">
  import { NATURAL_LINE, type Game } from '../../../game/engine';
  import type { CardInstance, Line, PitchZone } from '../../../game/types';
  import { cardName, html, t } from '../../../i18n';
  import { playCard } from '../../state/actions';
  import { view } from '../../state/session.svelte';
  import { pentagon, pentagonHtml, fullTypeLine, nationAndBio } from '../../text';
  import { FIELD_LINES, PITCH_ZONES, lineName, myPlanning } from '../../view/match';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';
  import ZoomCard from './ZoomCard.svelte';

  let { g, inst }: { g: Game; inst: CardInstance } = $props();

  const c = $derived(g.card(inst));

  function play(e: MouseEvent, line: Line | PitchZone | null, target: number | null = null) {
    const src = (e.currentTarget as Element).closest('.overlay')?.querySelector('.card');
    playCard(inst.uid, line, target, src ? src.getBoundingClientRect() : null);
  }

  // re-evaluated on every frame: the options change when your planning phase starts
  const s = $derived.by(() => {
    void view.frame;
    const planning = myPlanning(g);
    const check = planning ? g.canPlay('A', inst) : { ok: false, why: t('ui.modal.playsInPlanning') };
    const list: Line[] = c.type !== 'player' ? [] : c.position === 'GK' ? ['GK'] : FIELD_LINES;
    const lines = list.map((l) => ({
      line: l,
      ok: planning && g.canPlay('A', inst, l).ok,
      natural: c.type === 'player' && NATURAL_LINE[c.position] === l,
    }));
    const playerWhy =
      c.type === 'player' && !lines.some((l) => l.ok)
        ? planning
          ? (g.canPlay('A', inst).why ?? '')
          : t('ui.modal.playersInPlanning')
        : '';
    const targets = c.type === 'equipment' && check.ok ? g.equipTargets('A', inst).map((u) => ({ ...u })) : [];
    const terrain = g.conditions.terrain ? cardName(g.conditions.terrain.cardId) : '';
    return { check, lines, playerWhy, targets, terrain };
  });
</script>

<Overlay>
  <div class="dialog row">
    <ZoomCard cardId={inst.cardId} />
    <div class="dialog-body">
      <CloseButton />
      <h3>{cardName(inst.cardId)}</h3>
      <p class="subtitle">{fullTypeLine(c)}{nationAndBio(c)}</p>
      {#if c.type === 'player'}
        {#each s.lines as l (l.line)}
          <button class={['line-button', l.natural && 'natural']} disabled={!l.ok} onclick={(e) => play(e, l.line)}>
            <span>{t('ui.modal.putIn', { line: lineName(l.line) })}</span>
            <span class={['hint', l.natural ? 'natural' : 'penalty']}>
              {l.natural ? t('ui.modal.naturalPosition') : t('ui.modal.outOfPosition')}
            </span>
          </button>
        {/each}
        {#if s.playerWhy}<div class="why">{s.playerWhy}</div>{/if}
      {:else if c.type === 'equipment'}
        {#if s.check.ok}
          <p class="option-title">{@html html('ui.modal.equipWho', { cost: pentagon(c.cost) })}</p>
          {#each s.targets as u (u.uid)}
            <button class="line-button natural" onclick={(e) => play(e, null, u.uid)}>
              <span>{cardName(u.cardId)}</span><span class="hint">{lineName(u.line)}</span>
            </button>
          {/each}
        {:else}
          <div class="why">{s.check.why}</div>
        {/if}
        <p class="note">{t('ui.modal.equipHelp')}</p>
      {:else if c.type === 'condition' && c.condition === 'terrain'}
        {#if s.check.ok}
          <p class="option-title">{@html html('ui.modal.terrainWhere', { cost: pentagon(c.cost) })}</p>
          {#each PITCH_ZONES as z (z)}
            {@const line = g.zoneLine(z, 'A')}
            <button class="line-button natural" onclick={(e) => play(e, z)}>
              <span>
                {line === 'MID' ? t('ui.modal.terrainMid') : t('ui.modal.terrainYour', { line: lineName(line) })}
              </span>
              <span class="hint">{t(`ui.modal.terrainAlso.${line}`)}</span>
            </button>
          {/each}
        {:else}
          <div class="why">{s.check.why}</div>
        {/if}
        {#if s.terrain}
          <p class="note">{t('ui.modal.replaces', { card: s.terrain })}</p>
        {/if}
      {:else if (c.type === 'quick' && c.planning) || c.type === 'tactic' || c.type === 'condition'}
        <button class="line-button natural" disabled={!s.check.ok} onclick={(e) => play(e, null)}>
          <span>
            {c.type === 'quick'
              ? t('ui.modal.playCard', { card: cardName(inst.cardId) })
              : t('ui.modal.playType', { type: t(`game.types.${c.type}`).toLowerCase() })}
          </span>{@html pentagonHtml(c.cost, 'sm')}
        </button>
        {#if !s.check.ok}<div class="why">{s.check.why}</div>{/if}
      {:else if c.type === 'technique'}
        <p>{@html html('ui.modal.techniqueHelp')}</p>
      {:else}
        <p>{@html html('ui.modal.quickHelp')}</p>
      {/if}
    </div>
  </div>
</Overlay>
