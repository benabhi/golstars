<!--
  Your hand, fanned at the bottom of the screen, with the type filter bar. Cards you can
  play now glow; drag one to the pitch or tap it to see the options.
-->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import { t } from '../../../i18n';
  import { beginHandDrag } from '../../interaction/drag';
  import { layout, logicalHeight, logicalWidth } from '../../layout';
  import { HAND_TYPES, handType, openModal, sortHand, toggleHandFilter } from '../../state/actions';
  import { guarded } from '../../state/interaction.svelte';
  import { ui, view } from '../../state/session.svelte';
  import { canPlayAnywhere, myPlanning } from '../../view/match';
  import Card from '../cards/Card.svelte';

  let { g }: { g: Game } = $props();

  /** Fan geometry: card scale, spread and how much of each card hides below the screen. */
  function geometry(n: number) {
    const W0 = logicalWidth();
    const H0 = logicalHeight();
    if (layout.mode === 'portrait') {
      const s = Math.min(0.5, Math.max(0.36, W0 / 1100));
      const cw = 236 * s;
      const rowH = Math.min(150, Math.max(96, H0 * 0.12));
      const drop = Math.max(0, 330 * s - rowH - 12);
      const W = W0 - 24;
      const sp = n > 1 ? Math.min(cw * 0.8, (W - cw) / (n - 1)) : 0;
      return { s, sp, drop, rot: 2.5, curve: 1.6 };
    }
    const s = Math.min(0.62, Math.max(0.4, H0 / 1500));
    const cw = 236 * s;
    const sideW = Math.min(400, Math.max(300, W0 * 0.24));
    const rowH = Math.min(170, Math.max(92, H0 * 0.14));
    const drop = Math.max(0, 330 * s - rowH - 18);
    const W = W0 - 36 - sideW - 190;
    const sp = n > 1 ? Math.min(cw * 0.86, (W - cw - 20) / (n - 1)) : 0;
    return { s, sp, drop, rot: 3.5, curve: 2.6 };
  }

  const s = $derived.by(() => {
    void view.frame;
    const S = g.sides.A;
    const planning = myPlanning(g);
    const n = S.hand.length;
    const geo = geometry(n);
    const counts: Record<string, number> = {};
    for (const inst of S.hand) {
      const k = handType(g.card(inst).type);
      counts[k] = (counts[k] || 0) + 1;
    }
    const cards = S.hand.map((inst, i) => {
      const c = g.card(inst);
      const k = i - (n - 1) / 2;
      const type = handType(c.type);
      return {
        uid: inst.uid,
        cardId: inst.cardId,
        type,
        can: planning && canPlayAnywhere(g, inst),
        off: c.cost > S.momentum && g.turnSide === 'A',
        filter: ui.handFilter ? (ui.handFilter === type ? 'pick' : 'dim') : '',
        dragging: ui.dragUid === inst.uid,
        style: `--bdrop:${geo.drop.toFixed(0)}px;--x:${(k * geo.sp).toFixed(1)}px;--br:${(k * geo.rot).toFixed(2)}deg;--by:${(k * k * geo.curve).toFixed(1)}px;--z:${10 + i};--bs:${geo.s}`,
      };
    });
    return { cards, counts, filter: ui.handFilter };
  });
</script>

<div class="hand">
  <div class="hand-bar">
    {#each HAND_TYPES as k, i (k)}
      {@const label = t(`ui.hand.types.${k}.label`).toLowerCase()}
      <button
        class={['hand-filter', `t-${k}`, s.filter === k && 'on']}
        disabled={!s.counts[k]}
        data-tip={s.counts[k]
          ? t('ui.hand.filterTip', { type: label, key: i + 1 })
          : t('ui.hand.filterNone', { type: label })}
        onclick={guarded(() => toggleHandFilter(k))}
      >
        <kbd>{i + 1}</kbd><span>{t(`ui.hand.types.${k}.short`)}</span><b>{s.counts[k] || 0}</b>
      </button>
    {/each}
    <button class="hand-filter sort" data-tip={t('ui.hand.sortTip')} onclick={guarded(sortHand)}>
      <kbd>O</kbd><span>{t('ui.hand.sort')}</span>
    </button>
  </div>
  {#each s.cards as c (c.uid)}
    <div
      class={['hand-card', c.can && 'can', c.off && 'off', c.filter, c.dragging && 'dragging']}
      style={c.style}
      role="button"
      tabindex="-1"
      data-uid={c.uid}
      data-fid={c.uid}
      data-own="A"
      onpointerdown={(e) => beginHandDrag(e, c.uid)}
      onclick={guarded(() => openModal({ kind: 'hand', uid: c.uid }))}
      onkeydown={() => {}}
    >
      <span class="hand-tab t-{c.type}">{t(`ui.hand.types.${c.type}.tab`)}</span>
      <Card cardId={c.cardId} />
    </div>
  {/each}
</div>
