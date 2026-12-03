// View helpers for the match screen: small pure functions that turn engine state into
// what the components show (statuses, live stats, tips, result text...).
import { NATURAL_LINE, type Game } from '../../game/engine';
import type { CardInstance, Duel, Line, PitchZone, Stat, Unit } from '../../game/types';
import { cardName, cardText, html, messages, t } from '../../i18n';
import type { LiveStats } from '../components/cards/Card.svelte';
import { ui } from '../state/session.svelte';
import { pentagon, statLabel, statRows } from '../text';

export const FIELD_LINES: Line[] = ['DEF', 'MID', 'ATT'];
export const PITCH_ZONES: PitchZone[] = ['z0', 'z1', 'z2'];

/** It is your planning phase and the game waits for you. */
export const myPlanning = (g: Game): boolean => g.turnSide === 'A' && g.phase === 'planning' && !!ui.human?.phaseWait;

export const lineName = (line: Line): string => t(`game.lines.${line}`);

/** Label of an action or duel type ("Pase", "Cabezazo"...). */
export const actionLabel = (type: Duel['type']): string => t(`game.actions.${type}`);

/** The card can be played somewhere right now. */
export function canPlayAnywhere(g: Game, inst: CardInstance): boolean {
  const c = g.card(inst);
  if (c.type === 'player')
    return (c.position === 'GK' ? (['GK'] as Line[]) : FIELD_LINES).some((l) => g.canPlay('A', inst, l).ok);
  return g.canPlay('A', inst).ok;
}

/** Match clock: minute, or "Alargue" in extra time. */
export const clockText = (g: Game): string => (g.round > 10 ? t('ui.hud.extraTime') : g.minute() + "'");
export const currentRound = (g: Game): number => Math.min(g.round, g.maxRound);

export interface Status {
  /** chip class: yellow, warm, exhausted, out-of-position, equipment, terrain */
  kind: string;
  label: string;
  tip: string;
}

/** Visible states of a player on the pitch: a short chip and an explanation on hover. */
export function statusList(g: Game, u: Unit): Status[] {
  const c = g.playerCard(u);
  const out: Status[] = [];
  if (u.yellow) out.push({ kind: 'yellow', label: '', tip: t('ui.status.yellow') });
  if (g.isWarmingUp(u) && g.turnSide === u.owner)
    out.push({ kind: 'warm', label: t('ui.status.warmLabel'), tip: t('ui.status.warm') });
  if (u.exhausted) out.push({ kind: 'exhausted', label: t('ui.status.exhaustedLabel'), tip: t('ui.status.exhausted') });
  if (NATURAL_LINE[c.position] !== u.line)
    out.push({
      kind: 'out-of-position',
      label: t('ui.status.outOfPositionLabel'),
      tip: t('ui.status.outOfPosition', { position: t(`game.positions.${c.position}`), line: lineName(u.line) }),
    });
  if (u.equipment) {
    const name = cardName(u.equipment.cardId);
    out.push({
      kind: 'equipment',
      label: name.split(' ')[0],
      tip: t('ui.status.equipment', { card: name, text: cardText(u.equipment.cardId).text ?? '' }),
    });
  }
  const terrain = g.conditions.terrain;
  if (terrain && g.terrainZone && g.zoneOf(u) === g.terrainZone) {
    const name = cardName(terrain.cardId);
    out.push({
      kind: 'terrain',
      label: name.split(' ')[0],
      tip: t('ui.status.terrain', { card: name, text: cardText(terrain.cardId).text ?? '' }),
    });
  }
  return out;
}

const signed = (v: number) => `${v > 0 ? '+' : ''}${v}`;

/** Current stats of a player, for the big card (peek and dialogs). */
export function liveStats(g: Game, u: Unit): LiveStats {
  const out: LiveStats = {};
  for (const s of statRows(g.playerCard(u))) {
    const P = g.statParts(u, s);
    out[s] = { v: P.v, why: P.parts.map((m) => `${signed(m.v)} ${m.src}`) };
  }
  return out;
}

/** Stats shown on a unit on the pitch, by line. */
export const UNIT_STATS: Record<Line, Stat[]> = {
  DEF: ['defense', 'aerial'],
  MID: ['pass', 'dribble'],
  ATT: ['shot', 'dribble'],
  GK: ['save', 'aerial'],
};

export interface UnitStat {
  stat: Stat;
  label: string;
  v: number;
  cls: string;
  tip: string;
}
export function unitStats(g: Game, u: Unit): UnitStat[] {
  const c = g.playerCard(u);
  return UNIT_STATS[u.line].map((s) => {
    const base = c.stats[s] ?? 1;
    const P = g.statParts(u, s);
    const tip = P.parts.length
      ? `${statLabel(s)} ${base} → ${P.v}: ${P.parts.map((m) => `${signed(m.v)} ${m.src}`).join(', ')}`
      : '';
    return { stat: s, label: statLabel(s), v: P.v, cls: P.v > base ? 'up' : P.v < base ? 'down' : '', tip };
  });
}

/** Pitch column of the ball, left to right: your goal, z0, z1, z2, their goal. */
export function ballColumn(g: Game): PitchZone | 'goalA' | 'goalB' {
  const { owner, zone } = g.ball;
  return owner === 'A' ? (['z0', 'z1', 'z2', 'goalB'] as const)[zone] : (['z2', 'z1', 'z0', 'goalA'] as const)[zone];
}

/** Stable id per duel, so the duel overlay pops in once. */
const duelIds = new WeakMap<Duel, number>();
let duelSeq = 0;
export function duelId(d: Duel): number {
  let id = duelIds.get(d);
  if (!id) duelIds.set(d, (id = ++duelSeq));
  return id;
}

/** Final result sentence ("¡Ganaste! 2–1, con gol de oro."). */
export function resultText(g: Game): string {
  const r = g.result;
  if (!r) return '';
  const score = `${g.score.A}–${g.score.B}`;
  if (!r.winner) return t('ui.result.draw', { score });
  const how =
    r.how === 'penalties' && r.penalties
      ? t('ui.result.howPenalties', { score: `${r.penalties.A}–${r.penalties.B}` })
      : r.how === 'goldenGoal'
        ? t('ui.result.howGoldenGoal')
        : '';
  return t(r.winner === 'A' ? 'ui.result.won' : 'ui.result.lost', { score, how });
}

/** Coach's advice for the current moment (rich text). */
export function tipHtml(g: Game): string {
  const S = g.sides.A;
  if (g.turnSide !== 'A') return html('ui.tips.rivalTurn');
  if (g.phase === 'planning') {
    const affordable = (pred: (c: CardInstance) => boolean) =>
      S.hand.some((c) => pred(c) && g.card(c).cost <= S.momentum);
    if (
      !g.goalkeeper('A') &&
      affordable((c) => {
        const cd = g.card(c);
        return cd.type === 'player' && cd.position === 'GK';
      })
    )
      return html('ui.tips.needKeeper');
    const empty = FIELD_LINES.filter((l) => !g.lineUnits('A', l).length);
    if (empty.length && affordable((c) => g.card(c).type === 'player'))
      return html('ui.tips.emptyLines', { lines: empty.map(lineName).join(', ') });
    if (S.momentum > 0) return html('ui.tips.momentumLeft', { momentum: pentagon(S.momentum) });
    return html('ui.tips.toPlay');
  }
  if (g.phase === 'play') {
    if (g.ball.owner !== 'A') return html('ui.tips.noBall');
    if (g.setPiece === 'penalty') return html('ui.tips.penalty');
    if (g.setPiece === 'freeKick') return html('ui.tips.freeKick');
    if (g.setPiece === 'corner') return html('ui.tips.corner');
    if (!g.actorsFor('A', g.ball.zone).length) return html('ui.tips.noActors');
    return messages().ui.tips.byZone[g.ball.zone] + html('ui.tips.duelColors');
  }
  return '';
}

/** Short description of an action option ("Leo pasa hacia el Medio"). */
export function actionDescription(g: Game, o: ReturnType<Game['legalActions']>[number]): string {
  const actor = o.actorName;
  switch (o.type) {
    case 'pass':
      return t('ui.actionText.pass', { actor, zone: messages().ui.actionText.passZones[Math.min(3, g.ball.zone + 1)] });
    case 'dribble':
      return t('ui.actionText.dribble', { actor });
    case 'longBall':
      return t('ui.actionText.longBall', { actor });
    case 'shot':
      return t(o.longShot ? 'ui.actionText.longShot' : 'ui.actionText.shot', { actor });
    case 'cross':
    case 'cornerCross':
    case 'freeKickCross':
      return t(o.gkOut ? 'ui.actionText.crossKeeperOut' : 'ui.actionText.cross', {
        actor,
        crosser: o.crosserName ?? '',
      });
    case 'press':
      return t('ui.actionText.press', { actor });
    default:
      return actor;
  }
}

/** Where the card being dragged can be dropped. */
export interface DropTargets {
  /** your lines (players) */
  lines: Set<Line>;
  /** your players (equipment) */
  units: Set<number>;
  /** pitch columns (terrain) */
  zones: boolean;
  /** anywhere on the pitch (tactics, other conditions, planning quick plays) */
  pitch: boolean;
}

export function dropTargets(g: Game, uid: number | null): DropTargets | null {
  if (uid == null || !myPlanning(g)) return null;
  const inst = g.sides.A.hand.find((c) => c.uid === uid);
  if (!inst) return null;
  const c = g.card(inst);
  const out: DropTargets = { lines: new Set(), units: new Set(), zones: false, pitch: false };
  if (c.type === 'player') {
    for (const l of ['GK', ...FIELD_LINES] as Line[]) if (g.canPlay('A', inst, l).ok) out.lines.add(l);
  } else if (c.type === 'equipment') {
    if (g.canPlay('A', inst).ok) for (const u of g.equipTargets('A', inst)) out.units.add(u.uid);
  } else if (c.type === 'condition' && c.condition === 'terrain') {
    out.zones = g.canPlay('A', inst).ok;
  } else out.pitch = g.canPlay('A', inst).ok;
  return out;
}
