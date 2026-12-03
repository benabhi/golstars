<!--
  Side panel: whose turn it is and the phase, the coach's advice, what you can do now
  (planning, actions with a duel preview, abilities) and the play-by-play.
-->
<script lang="ts">
  import { CARDS } from '../../../game/cards/catalog';
  import type { Game } from '../../../game/engine';
  import { cardName, cardText, html, messages, t } from '../../../i18n';
  import { doAction, endPhase, goToMenu, startGame, toggleTechnique, useAbility, useCoach } from '../../state/actions';
  import { guarded } from '../../state/interaction.svelte';
  import { ui, view } from '../../state/session.svelte';
  import { TEAM } from '../../teams';
  import { artUrl, pentagon, pentagonHtml } from '../../text';
  import { actionDescription, actionLabel, clockText, currentRound, resultText, tipHtml } from '../../view/match';
  import Log from './Log.svelte';

  let { g }: { g: Game } = $props();

  const PHASE_INDEX: Record<string, number> = { planning: 2, play: 3, end: 4 };

  const s = $derived.by(() => {
    void view.frame;
    const H = ui.human;
    const mine = g.turnSide === 'A';
    const coachId = g.sides.A.coach;
    let mode: 'over' | 'wait' | 'planning' | 'play' = 'wait';
    let waitText = '';
    if (g.over) mode = 'over';
    else if (g.phase === 'mulligan' || g.phase === 'halftime')
      waitText = H?.askWait
        ? t('ui.panel.chooseInDialog')
        : g.phase === 'mulligan'
          ? t('ui.panel.rivalMulligan')
          : t('ui.panel.rivalSubs');
    else if (g.phase === 'penalties') waitText = t('ui.panel.shootout');
    else if (!mine || !H?.phaseWait) waitText = mine ? t('ui.panel.resolving') : t('ui.panel.rivalPlays');
    else mode = g.phase === 'planning' ? 'planning' : 'play';

    const abilities = (
      mode === 'planning' || (mode === 'play' && g.ball.owner === 'A') ? g.usableAbilities('A') : []
    ).map(({ unit, ability, cost }) => ({
      uid: unit.uid,
      id: ability.id,
      cost,
      player: cardName(unit.cardId),
      name: cardText(unit.cardId).abilities?.[ability.id]?.name ?? ability.id,
      text: cardText(unit.cardId).abilities?.[ability.id]?.text ?? '',
    }));
    const coach = mode === 'planning' ? g.coachAbility('A') : null;
    const actions =
      mode === 'play' && !g.busy
        ? g.legalActions('A').map((o) => ({
            key: `${o.type}:${o.actor}`,
            type: o.type,
            actor: o.actor,
            label: actionLabel(o.type),
            atk: o.atk,
            def: o.def,
            desc: `${actionDescription(g, o)} · ${t('ui.panel.against', { defender: o.defName })}`,
            techs: o.techs.map((tq) => ({ ...tq })),
          }))
        : [];
    return {
      over: g.over,
      mine,
      tcol: g.over ? 'var(--gold)' : TEAM[g.turnSide || 'A'].color,
      who: g.over ? t('ui.panel.final') : mine ? t('ui.panel.yourTurn') : t('ui.panel.theirTurn'),
      roundLine: t('ui.panel.roundShort', {
        round: currentRound(g),
        clock: g.inExtraTime() ? t('ui.panel.extraTime', { clock: clockText(g) }) : clockText(g),
      }),
      phaseIndex: PHASE_INDEX[g.phase] ?? 1,
      tip: ui.tips && !g.over ? tipHtml(g) : '',
      coachArt: coachId ? CARDS[coachId] : null,
      mode,
      waitText,
      result: resultText(g),
      noPlayers: g.sides.A.noPlayersTurn === g.turnNo,
      abilities,
      coach:
        coach && coach.ok ? { name: cardName(coach.coach.id), effect: cardText(coach.coach.id).effect ?? '' } : null,
      withBall: g.ball.owner === 'A',
      busy: g.busy,
      actions,
      noActionsText: g.turnOver ? t('ui.panel.playPhaseOver') : t('ui.panel.noActors'),
      techSel: { ...ui.techSel },
    };
  });
</script>

<div class="side">
  <div class={['top', !s.over && (s.mine ? 'mine' : 'theirs')]} style="--tcol:{s.tcol}">
    <div class="turn-label"><span>{s.who}</span><small>{s.roundLine}</small></div>
    <div class="phase">
      {#each messages().ui.panel.phases as p, i (i)}
        <span class={i === s.phaseIndex ? 'on' : i < s.phaseIndex ? 'done' : ''}>{p}</span>
      {/each}
    </div>
  </div>
  <div class="body">
    {#if s.tip}
      <div class="coach-tip">
        <img
          src={artUrl(s.coachArt ? s.coachArt.art : 'coach-montes')}
          style:object-position={s.coachArt ? s.coachArt.artPos : '40% 15%'}
          alt=""
        />
        <div>{@html s.tip}</div>
      </div>
    {/if}
    {#if s.mode === 'over'}
      <div class="heading">{t('ui.panel.matchOver')}</div>
      <p>{s.result}</p>
      <button class="btn-big" onclick={startGame}>{t('ui.panel.rematch')}</button>
      <button class="btn-big secondary" onclick={goToMenu}>{t('ui.panel.menu')}</button>
    {:else if s.mode === 'wait'}
      <div class="wait"><span class="dot"></span>{s.waitText}</div>
    {:else if s.mode === 'planning'}
      <div class="heading">{t('ui.panel.planningTitle')}</div>
      {#if s.noPlayers}<div class="why">{t('game.why.sentOff')}</div>{/if}
      <p class="planning-help">{@html html('ui.panel.planningHelp', { cost: pentagon(1) })}</p>
      {#each s.abilities as ab (ab.uid + ab.id)}
        <div class="ability">
          <span><b>{ab.player}</b>: {ab.name}</span>
          <button class="pill" onclick={guarded(() => useAbility(ab.uid, ab.id))}>
            {@html pentagonHtml(ab.cost, 'sm')}
            {t('ui.panel.use')}
          </button>
        </div>
      {/each}
      {#if s.coach}
        <div class="ability coach-ability">
          <span>{@html html('ui.panel.coachOnce', { coach: s.coach.name, effect: s.coach.effect })}</span>
          <button class="pill" onclick={guarded(useCoach)}>{t('ui.panel.use')}</button>
        </div>
      {/if}
      <button class="btn-big" onclick={guarded(endPhase)}>{t('ui.panel.toPlayPhase')}</button>
    {:else}
      <div class="heading">{s.withBall ? t('ui.panel.withBall') : t('ui.panel.withoutBall')}</div>
      {#if s.busy}
        <div class="wait"><span class="dot"></span>{t('ui.panel.duelRunning')}</div>
      {:else if s.actions.length}
        <div class="actions">
          {#each s.actions as o (o.key)}
            <div
              class={['action', o.atk > o.def ? 'good' : 'bad']}
              role="button"
              tabindex="0"
              onclick={guarded(() => doAction(o.type, o.actor))}
              onkeydown={(e) => e.key === 'Enter' && doAction(o.type, o.actor)}
            >
              <span class="label">{o.label}</span>
              <span class="vs">{o.atk}<small>vs {o.def}</small></span>
              {#if o.atk === o.def}<span class="tie">{t('ui.panel.tie')}</span>{/if}
              <span class="desc">{o.desc}</span>
              {#if o.techs.length}
                <div class="techniques">
                  {#each o.techs as tq (tq.uid)}
                    <span
                      class={['tech-option', s.techSel[o.key] === tq.uid && 'on']}
                      role="button"
                      tabindex="-1"
                      onclick={guarded((e: MouseEvent) => {
                        e.stopPropagation();
                        toggleTechnique(o.key, tq.uid);
                      })}
                      onkeydown={() => {}}
                    >
                      + {tq.name}
                      {#if tq.cost < tq.base}<s>{tq.base}</s>{/if}{@html pentagonHtml(tq.cost, 'sm')}
                    </span>
                  {/each}
                </div>
              {/if}
            </div>
          {/each}
        </div>
      {:else}
        <p class="panel-note">{s.noActionsText}</p>
      {/if}
      {#each s.abilities as ab (ab.uid + ab.id)}
        <div class="ability">
          <span><b>{ab.player}</b>: {ab.name} — {ab.text}</span>
          <button class="pill" onclick={guarded(() => useAbility(ab.uid, ab.id))}>
            {@html pentagonHtml(ab.cost, 'sm')}
            {t('ui.panel.use')}
          </button>
        </div>
      {/each}
      <button class={['btn-big', s.actions.length && 'secondary']} disabled={s.busy} onclick={guarded(endPhase)}>
        {t('ui.panel.endTurn')}
      </button>
    {/if}
  </div>
  <div class="log-wrap">
    <div class="heading">{t('ui.panel.log')}</div>
    <Log {g} limit={50} />
  </div>
</div>
