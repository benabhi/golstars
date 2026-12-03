<!-- A player on the pitch: current stats and why, states, abilities and moving it. -->
<script lang="ts">
  import { NATURAL_LINE, type Game } from '../../../game/engine';
  import { cardName, cardText, t } from '../../../i18n';
  import { moveUnit, useAbility } from '../../state/actions';
  import { ui, view } from '../../state/session.svelte';
  import { nationAndBio, pentagonHtml, statLabel, statRows } from '../../text';
  import { FIELD_LINES, lineName, liveStats } from '../../view/match';
  import CloseButton from './CloseButton.svelte';
  import Overlay from './Overlay.svelte';
  import ZoomCard from './ZoomCard.svelte';

  let { g, uid }: { g: Game; uid: number } = $props();

  const s = $derived.by(() => {
    void view.frame;
    const u = g.findUnit(uid);
    if (!u) return null;
    const c = g.playerCard(u);
    const mine = u.owner === 'A';
    const planning = mine && g.turnSide === 'A' && g.phase === 'planning' && !!ui.human?.phaseWait;
    const live = liveStats(g, u);
    const rows = statRows(c).map((st) => {
      const base = c.stats[st] ?? 1;
      const L = live[st] ?? { v: base, why: [] };
      return { st, label: statLabel(st), base, v: L.v, why: L.why, cls: L.v > base ? 'up' : L.v < base ? 'down' : '' };
    });
    const status = [
      u.exhausted ? t('ui.modal.exhausted') : t('ui.modal.ready'),
      u.yellow ? t('ui.modal.hasYellow') : '',
      g.isWarmingUp(u) && g.turnSide === u.owner ? t('ui.modal.warming') : '',
      NATURAL_LINE[c.position] !== u.line ? t('ui.modal.outOfPositionFull') : '',
    ].filter(Boolean);
    const abilities = mine
      ? g
          .usableAbilities('A')
          .filter((o) => o.unit === u)
          .map(({ ability, cost }) => ({
            id: ability.id,
            cost,
            name: cardText(u.cardId).abilities?.[ability.id]?.name ?? '',
          }))
      : [];
    const moves =
      planning && u.line !== 'GK'
        ? FIELD_LINES.filter((l) => l !== u.line).map((l) => ({
            line: l,
            ok: g.sides.A.momentum >= 1 && g.lineUnits('A', l).length < 4,
          }))
        : [];
    return { u: { ...u }, c, mine, live, rows, status, abilities, moves };
  });
</script>

{#if s}
  <Overlay>
    <div class="dialog row">
      <ZoomCard cardId={s.u.cardId} live={s.live} />
      <div class="dialog-body">
        <CloseButton />
        <h3>{cardName(s.u.cardId)}</h3>
        <p class="subtitle">
          {s.mine ? t('ui.modal.yourPlayer') : t('ui.modal.rivalPlayer')} · {lineName(s.u.line)}{nationAndBio(s.c)}
        </p>
        <p class="now-stats">
          {t('ui.modal.now')}
          {#each s.rows as r, i (r.st)}{i ? ' · ' : ''}{r.label} <b class={r.cls}>{r.v}</b>{/each}
        </p>
        {#if s.rows.some((r) => r.why.length)}
          <ul class="why-list">
            {#each s.rows.filter((r) => r.why.length) as r (r.st)}
              <li><b>{r.label}</b> {r.base} → {r.v}: {r.why.join(', ')}</li>
            {/each}
          </ul>
        {/if}
        {#each s.status as line, i (i)}<p class="status-line">{line}</p>{/each}
        {#each s.abilities as ab (ab.id)}
          <button class="line-button natural" onclick={() => useAbility(s.u.uid, ab.id)}>
            <span>{t('ui.modal.useAbility', { ability: ab.name })}</span>{@html pentagonHtml(ab.cost, 'sm')}
          </button>
        {/each}
        {#each s.moves as m (m.line)}
          <button class="line-button" disabled={!m.ok} onclick={() => moveUnit(s.u.uid, m.line)}>
            <span>{t('ui.modal.moveTo', { line: lineName(m.line) })}</span>{@html pentagonHtml(1, 'sm')}
          </button>
        {/each}
      </div>
    </div>
  </Overlay>
{/if}
