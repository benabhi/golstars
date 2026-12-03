<!-- Response window: a duel is on and you may answer with a Quick play. -->
<script lang="ts">
  import type { Game } from '../../../game/engine';
  import type { Duel } from '../../../game/types';
  import { html, t } from '../../../i18n';
  import { respond } from '../../state/actions';
  import { view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import { modsText, pentagon } from '../../text';
  import { actionLabel } from '../../view/match';
  import Card from '../cards/Card.svelte';
  import Overlay from './Overlay.svelte';

  let { g, duel, options }: { g: Game; duel: Duel; options: number[] } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const tt = g.totals(duel);
    const defending = duel.defSide === 'A';
    const action = actionLabel(duel.type);
    return {
      title: defending ? t('ui.respond.attacked', { action }) : t('ui.respond.yourPlay', { action }),
      desc: duel.desc || '',
      atk: { name: g.nameOf(duel.atkUnit), v: tt.atk, mods: modsText(duel.atkMods), color: TEAM[duel.atkSide].color },
      def: {
        name: duel.defender ? g.nameOf(duel.defender) : t('ui.board.restOfTeam'),
        v: tt.def,
        mods: modsText(duel.defMods),
        color: TEAM[duel.defSide].color,
      },
      winning: defending ? tt.atk <= tt.def : tt.atk > tt.def,
      momentum: g.sides.A.momentum,
      cards: options
        .map((uid) => g.sides.A.hand.find((c) => c.uid === uid))
        .filter((c) => !!c)
        .map((c) => ({ uid: c.uid, cardId: c.cardId })),
    };
  });
</script>

<Overlay closable={false}>
  <div class="dialog wide">
    <h3>{s.title}</h3>
    <p class="muted" style="margin:0">{s.desc}</p>
    <div class="duel-box">
      <div>
        <div class="duel-name">{s.atk.name}</div>
        <div class="number" style:color={s.atk.color}>{s.atk.v}</div>
        <div class="mods">{s.atk.mods || '\u00a0'}</div>
      </div>
      <div class="vs">{t('ui.board.vs')}</div>
      <div>
        <div class="duel-name">{s.def.name}</div>
        <div class="number" style:color={s.def.color}>{s.def.v}</div>
        <div class="mods">{s.def.mods || '\u00a0'}</div>
      </div>
    </div>
    <p class={['duel-verdict', s.winning && 'winning']}>
      {s.winning ? t('ui.respond.winning') : t('ui.respond.losing')}
      {@html html('ui.respond.canRespond', { momentum: pentagon(s.momentum) })}
    </p>
    <div class="quick-list">
      {#each s.cards as c (c.uid)}
        <Card
          cardId={c.cardId}
          role="button"
          tabindex={0}
          onclick={() => respond(c.uid)}
          onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && respond(c.uid)}
        />
      {/each}
    </div>
    <button class="btn-big secondary" onclick={() => respond(null)}>{t('ui.respond.pass')}</button>
  </div>
</Overlay>
