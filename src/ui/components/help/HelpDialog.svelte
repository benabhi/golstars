<!--
  "How to play": a full-screen guide with a section list on the side (tabs on top in
  portrait), icons, real cards as examples and small diagrams.
-->
<script lang="ts" module>
  // the last section seen, so reopening the help goes back to it
  let lastSection = 'match';
</script>

<script lang="ts">
  import { CARDS } from '../../../game/cards/catalog';
  import { EXTRA_HALF_ROUNDS, HALF_ROUNDS } from '../../../game/engine';
  import type { CardDef } from '../../../game/types';
  import { messages, t } from '../../../i18n';
  import { closeModal, zoomCard } from '../../state/actions';
  import { iconUrl, pentagonHtml } from '../../text';
  import Card from '../cards/Card.svelte';
  import Overlay from '../dialogs/Overlay.svelte';
  import HelpIcon from './HelpIcon.svelte';

  const help = $derived(messages().help);
  const S = $derived(help.sections);

  const SECTIONS = [
    { id: 'match', icon: 'clock' },
    { id: 'turn', icon: 'refresh' },
    { id: 'cards', icon: 'cards' },
    { id: 'table', icon: 'table' },
    { id: 'actions', icon: 'duel' },
    { id: 'markers', icon: 'marker' },
    { id: 'shortcuts', icon: 'keyboard' },
  ] as const;
  type SectionId = (typeof SECTIONS)[number]['id'];

  let current = $state<SectionId>(lastSection as SectionId);
  function go(id: SectionId) {
    current = lastSection = id;
  }

  /** Rich text: <b> and the {momentum} pentagon. Texts come from our own locale files. */
  const rich = (s: string) => s.replaceAll('{momentum}', pentagonHtml('M', 'sm'));

  const CARD_TYPES = ['player', 'technique', 'quick', 'tactic', 'condition', 'equipment'] as const;
  /** An example card of each type: the most expensive one (a well-known player for players). */
  const examples = CARD_TYPES.map((type) => {
    if (type === 'player' && CARDS.leo) return { type, id: 'leo' };
    const list = Object.values(CARDS).filter((c: CardDef) => c.type === type);
    list.sort((a, b) => b.cost - a.cost);
    return { type, id: list[0]?.id };
  }).filter((e) => e.id);

  const HALF = HALF_ROUNDS;
  const EXTRA_HALF = EXTRA_HALF_ROUNDS;
</script>

<Overlay class="help-overlay">
  <div class="dialog help-screen">
    <header class="help-header">
      <img class="logo-icon" src={iconUrl} alt="" />
      <div>
        <h3>{help.title}</h3>
        <div class="help-sub">{help.subtitle}</div>
      </div>
      <button class="close-button" aria-label={t('ui.modal.close')} onclick={closeModal}>×</button>
    </header>
    <nav class="help-nav">
      {#each SECTIONS as sec (sec.id)}
        <button class={{ on: current === sec.id }} onclick={() => go(sec.id)}>
          <HelpIcon name={sec.icon} size={20} />
          <span>{S[sec.id].title}</span>
        </button>
      {/each}
    </nav>
    <section class="help-body">
      {#key current}
        <div class="help-page">
          <h4>{S[current].title}</h4>
          <p class="help-intro">{@html rich(S[current].intro)}</p>

          {#if current === 'match'}
            <div class="timeline" aria-hidden="true">
              <div class="half">
                {#each Array(HALF) as _, i (i)}<i></i>{/each}
                <span>1º · 0'–45'</span>
              </div>
              <b class="ht"><HelpIcon name="whistle" size={18} /></b>
              <div class="half">
                {#each Array(HALF) as _, i (i)}<i></i>{/each}
                <span>2º · 45'–90'</span>
              </div>
              <div class="half extra">
                {#each Array(EXTRA_HALF * 2) as _, i (i)}<i class={{ gap: i === EXTRA_HALF }}></i>{/each}
                <span>{t('ui.hud.extraTimeShort')} · 90'–120'</span>
              </div>
            </div>
            <div class="tiles">
              {#each S.match.items as it (it.title)}
                <div class="tile">
                  <span class="tile-icon"><HelpIcon name={it.icon} /></span>
                  <div>
                    <b>{it.title}</b>
                    <p>{@html rich(it.text)}</p>
                  </div>
                </div>
              {/each}
            </div>
          {:else if current === 'turn'}
            <ol class="steps">
              {#each S.turn.steps as st, i (st.title)}
                <li>
                  <span class="step-n">{i + 1}</span>
                  <span class="tile-icon"><HelpIcon name={st.icon} /></span>
                  <b>{st.title}</b>
                  <p>{@html rich(st.text)}</p>
                </li>
              {/each}
            </ol>
            <p class="help-tip">{@html rich(S.turn.tip)}</p>
          {:else if current === 'cards'}
            <div class="card-types">
              {#each examples as ex (ex.type)}
                <div class="card-type">
                  <div
                    class="card-type-art"
                    role="button"
                    tabindex="0"
                    onclick={() => zoomCard(ex.id)}
                    onkeydown={(e) => e.key === 'Enter' && zoomCard(ex.id)}
                  >
                    <Card cardId={ex.id} />
                  </div>
                  <b>{t(`game.types.${ex.type}`)}</b>
                  <p>{S.cards.types[ex.type]}</p>
                </div>
              {/each}
            </div>
          {:else if current === 'table'}
            <div class="mini-pitch" aria-hidden="true">
              <div class="pitch-half a">
                {#each S.table.lines as l (l)}<span>{l}</span>{/each}
              </div>
              <div class="pitch-half b">
                {#each [...S.table.lines].reverse() as l (l)}<span>{l}</span>{/each}
              </div>
              <i class="center"></i>
            </div>
            <div class="tiles">
              {#each S.table.items as it (it.title)}
                <div class="tile">
                  <span class="tile-icon"><HelpIcon name={it.icon} /></span>
                  <div>
                    <b>{it.title}</b>
                    <p>{@html rich(it.text)}</p>
                  </div>
                </div>
              {/each}
            </div>
          {:else if current === 'actions'}
            <div class="tiles actions">
              {#each S.actions.items as it (it.title)}
                <div class="tile">
                  <span class="tile-icon"><HelpIcon name={it.icon} /></span>
                  <div>
                    <b>{it.title}</b> <span class="duel-badge">{it.duel}</span>
                    <p>{@html rich(it.text)}</p>
                  </div>
                </div>
              {/each}
            </div>
            <p class="help-tip">{@html rich(S.actions.footer)}</p>
          {:else if current === 'markers'}
            <div class="markers">
              {#each S.markers.rows as row (row.chip)}
                <div class="marker-row">
                  <span class="marker-chip">
                    {#if row.chip === 'stats'}
                      <b class="up-color">5</b> <b class="down-color">3</b>
                    {:else}
                      <span class="chip {row.chip}">{row.label}</span>
                    {/if}
                  </span>
                  <p>{row.text}</p>
                </div>
              {/each}
            </div>
          {:else}
            <div class="markers">
              {#each S.shortcuts.rows as row (row[0])}
                <div class="marker-row">
                  <span class="marker-chip">
                    {#each row[0].split(' · ') as k (k)}<kbd>{k}</kbd>{/each}
                  </span>
                  <p>{row[1]}</p>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/key}
    </section>
  </div>
</Overlay>
