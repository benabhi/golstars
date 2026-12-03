// Rules engine.
// -----------------------------------------------------------------------------
// The engine knows nothing about the user interface. Each side ("A" and "B") has a
// controller that makes the decisions:
//   turnPhase(game, side, phase)       -> Promise that resolves when the side ends the phase
//   respond(game, side, duel, options) -> Promise<uid | null> (Quick play to use, or none)
// Today there is a human controller (the UI) and an AI controller (ai.ts). A network
// controller (another player) could be added without changing the engine.
//
// Every state change calls emit(); listeners (the UI) redraw from the current state.
// -----------------------------------------------------------------------------
import { cardName, cardText, messages, t } from '../i18n';
import { CARDS } from './cards/catalog';
import { createRng } from './rng';
import type {
  ActionPreview,
  ActionType,
  Ball,
  BallZone,
  CardDef,
  CardInstance,
  Carrier,
  CoachCard,
  DeckList,
  Duel,
  DuelTotals,
  FieldLine,
  GameApi,
  KeywordId,
  Line,
  LogEntry,
  LogKind,
  MatchMode,
  MatchResult,
  Modifier,
  Phase,
  PitchZone,
  PlayCheck,
  PlayerCard,
  Position,
  SetPiece,
  Side,
  SideState,
  Stat,
  StatBreakdown,
  TechniqueCard,
  TechniqueOption,
  Unit,
} from './types';

export const FIELD_LINES: FieldLine[] = ['DEF', 'MID', 'ATT'];
/** Line where each printed position plays without penalty. */
export const NATURAL_LINE: Record<Position, Line> = { DF: 'DEF', MF: 'MID', FW: 'ATT', GK: 'GK' };
export const PITCH_ZONES: PitchZone[] = ['z0', 'z1', 'z2'];
/** Line of the side with the ball that acts in each ball zone. */
const ACTOR_LINE: FieldLine[] = ['DEF', 'MID', 'ATT', 'ATT'];
/** Line of the defending side that defends each ball zone. */
const DEFENDING_LINE: Line[] = ['ATT', 'MID', 'DEF', 'GK'];
/** Line of the side without the ball that presses in each ball zone. */
const PRESS_LINE: FieldLine[] = ['ATT', 'MID', 'DEF', 'DEF'];
const SET_PIECE_ACTIONS: ActionType[] = ['freeKick', 'penalty', 'cornerCross', 'freeKickCross'];
const SHOT_KINDS = ['shot', 'freeKick', 'penalty', 'header'];
const MAX_PER_LINE = 4;
const HAND_LIMIT = 8;
const MAX_MOMENTUM = 10;
/** Rounds per half: 5 rounds of 9 minutes (45'). */
export const HALF_ROUNDS = 5;
export const REGULATION_ROUNDS = HALF_ROUNDS * 2;
/** Rounds of extra time (cup): 2 rounds of 15 minutes. */
export const EXTRA_TIME_ROUNDS = 2;

/** The ball zone seen from the other side (0 <-> 2, midfield stays, the box becomes their defence). */
const mirror = (z: BallZone): BallZone => (z <= 2 ? ((2 - z) as BallZone) : 0);
export const other = (s: Side): Side => (s === 'A' ? 'B' : 'A');

/** Who decides for a side. See the header of this file. */
export interface Controller {
  turnPhase(g: Game, side: Side, phase: 'planning' | 'play'): Promise<void>;
  respond(g: Game, side: Side, duel: Duel, options: number[]): Promise<number | null>;
  mulligan?(g: Game, side: Side, next: number): Promise<boolean>;
  scry?(g: Game, side: Side, top: CardInstance): Promise<boolean>;
  substitutions?(g: Game, side: Side, max: number): Promise<number[]>;
}

export interface GameOptions {
  controllers: Record<Side, Controller>;
  names?: Record<Side, string>;
  /** Same deck for both sides (tests), or one per side. */
  deck?: DeckList;
  decks?: Record<Side, DeckList>;
  mode?: MatchMode;
  seed?: number;
  /** Pause after each visible step, in ms (0 in tests). */
  delay?: number;
  first?: Side | null;
  /** Awaited at the start of every turn (the UI waits for its turn banner there). */
  turnGate?: (g: Game) => Promise<void>;
}

type Listener = (g: Game) => void;

interface ActionRequest {
  type: ActionType;
  side: Side;
  actor: Unit | null;
}

export class Game implements GameApi {
  readonly ctrl: Record<Side, Controller>;
  readonly mode: MatchMode;
  readonly rand: () => number;
  readonly delayMs: number;
  private readonly turnGate?: (g: Game) => Promise<void>;
  private uidSeq = 1;
  private listeners: Listener[] = [];

  log: LogEntry[] = [];
  round = 1;
  maxRound = REGULATION_ROUNDS;
  turnNo = 0;
  turnSide: Side | null = null;
  phase: Phase = 'setup';
  score: Record<Side, number> = { A: 0, B: 0 };
  /** Shared conditions in play. */
  conditions: Record<'stadium' | 'weather' | 'terrain', CardInstance | null> = {
    stadium: null,
    weather: null,
    terrain: null,
  };
  /** Pitch column where the terrain is: z0 (A's defence), z1 (midfield), z2 (A's attack). */
  terrainZone: PitchZone | null = null;
  readonly firstSide: Side;
  goldenGoal = false;
  over = false;
  result: MatchResult | null = null;
  duel: Duel | null = null;
  ball: Ball = { owner: 'A', zone: 1 };
  carrier: Carrier | null = null;
  setPiece: SetPiece | null = null;
  turnOver = false;
  busy = false;
  private keepersPlaced = false;
  substitutionsFor: { side: Side; max: number } | null = null;
  penaltyKicks: Record<Side, boolean[]> | null = null;
  sides: Record<Side, SideState>;

  constructor({
    controllers,
    names = { A: t('game.teams.A'), B: t('game.teams.defaultB') },
    deck,
    decks,
    mode = 'friendly',
    seed = Date.now(),
    delay = 0,
    first = null,
    turnGate,
  }: GameOptions) {
    this.turnGate = turnGate;
    this.ctrl = controllers;
    this.mode = mode;
    this.rand = createRng(seed);
    this.delayMs = delay;
    this.firstSide = first || (this.rand() < 0.5 ? 'A' : 'B');
    const sides = {} as Record<Side, SideState>;
    for (const s of ['A', 'B'] as Side[]) {
      const list = decks ? decks[s] : deck;
      if (!list) throw new Error('Game needs a deck for each side');
      const cards: CardInstance[] = [];
      for (const [id, n] of Object.entries(list.cards))
        for (let i = 0; i < n; i++) cards.push({ uid: this.uidSeq++, cardId: id, owner: s });
      this.shuffle(cards);
      sides[s] = {
        name: names[s],
        deck: cards,
        hand: [],
        bench: [],
        sentOff: [],
        lines: { DEF: [], MID: [], ATT: [], GK: [] },
        tactics: [],
        momentum: 0,
        bonus: 0,
        pressUsed: 0,
        restUsed: false,
        coach: list.coach ?? null,
        coachUsed: false,
        warmUpTurn: -1,
        wallUntil: -1,
        noPlayersTurn: -1,
        mulligans: 0,
      };
    }
    this.sides = sides;
  }

  // ------------------------------------------------------------ utilities
  on(fn: Listener): void {
    this.listeners.push(fn);
  }
  emit(): void {
    for (const fn of this.listeners) fn(this);
  }
  async pause(ms = this.delayMs): Promise<void> {
    this.emit();
    if (ms) await new Promise((r) => setTimeout(r, ms));
  }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  say(text: string, side: Side | null = null, kind: LogKind = 'info', extra: Partial<LogEntry> = {}): void {
    this.log.unshift({ n: this.log.length, text, side, kind, round: this.round, ...extra });
    this.emit();
  }
  card(x: string | CardInstance): CardDef {
    return CARDS[typeof x === 'string' ? x : x.cardId];
  }
  /** The card of a unit on the pitch (always a player). */
  playerCard(u: CardInstance): PlayerCard {
    return this.card(u) as PlayerCard;
  }
  nameOf(u: CardInstance | null | undefined): string {
    return u ? cardName(u.cardId) : t('game.restOfTeam');
  }
  teamName(s: Side): string {
    return this.sides[s].name;
  }
  /** Match clock at the end of the current round: 45' per half, 15' per half of extra time. */
  minute(): number {
    const r = Math.min(this.maxRound, this.round);
    if (r <= REGULATION_ROUNDS) return Math.round((r * 45) / HALF_ROUNDS);
    return 90 + Math.round(((r - REGULATION_ROUNDS) * 30) / EXTRA_TIME_ROUNDS);
  }
  /** Momentum each turn starts with: the round number, up to 10. */
  momentumCap(): number {
    return Math.min(this.round, MAX_MOMENTUM);
  }
  /** The match is in extra time. */
  inExtraTime(): boolean {
    return this.round > REGULATION_ROUNDS;
  }

  draw(side: Side, n = 1): void {
    const S = this.sides[side];
    for (let i = 0; i < n; i++) {
      const c = S.deck.shift();
      if (!c) {
        S.tired = true;
        this.say(t('game.log.deckOut', { team: S.name }), side, 'warn');
        return;
      }
      S.hand.push(c);
    }
  }

  allUnits(side: Side): Unit[] {
    const L = this.sides[side].lines;
    return [...L.GK, ...L.DEF, ...L.MID, ...L.ATT];
  }
  lineUnits(side: Side, line: Line): Unit[] {
    return this.sides[side].lines[line];
  }
  findUnit(uid: number): Unit | null {
    for (const s of ['A', 'B'] as Side[]) for (const u of this.allUnits(s)) if (u.uid === uid) return u;
    return null;
  }
  hasKeyword(u: Unit | null | undefined, kw: KeywordId): boolean {
    if (!u) return false;
    if (this.playerCard(u).keywords.includes(kw)) return true;
    const eq = u.equipment ? this.card(u.equipment) : null;
    return !!(eq && eq.type === 'equipment' && (eq.equipment.grants || []).includes(kw));
  }
  conditionList(): CardInstance[] {
    return [this.conditions.stadium, this.conditions.weather, this.conditions.terrain].filter(
      (c): c is CardInstance => !!c,
    );
  }
  /** Physical pitch column (seen from A): A-DEF and B-ATT share z0, both midfields z1, A-ATT and B-DEF z2. */
  zoneOf(u: Unit | null): PitchZone | null {
    if (!u || u.line === 'GK') return null;
    const i = { DEF: 0, MID: 1, ATT: 2 }[u.line];
    return `z${u.owner === 'A' ? i : 2 - i}` as PitchZone;
  }
  equipTargets(side: Side, inst: CardInstance): Unit[] {
    const c = this.card(inst);
    if (c.type !== 'equipment') return [];
    const e = c.equipment;
    if (e.unique && this.allUnits(side).some((u) => u.equipment && u.equipment.cardId === inst.cardId)) return [];
    return this.allUnits(side).filter(
      (u) => !u.equipment && (!e.onlyPosition || this.playerCard(u).position === e.onlyPosition),
    );
  }
  /** Takes a player off the pitch; its equipment goes to the bench. */
  removeUnit(u: Unit, dest: 'sentOff' | 'hand' | 'injury' | 'bench'): void {
    const S = this.sides[u.owner];
    S.lines[u.line] = S.lines[u.line].filter((x) => x !== u);
    if (u.equipment) {
      S.bench.push(u.equipment);
      u.equipment = null;
    }
    if (this.carrier && this.carrier.uid === u.uid) this.carrier = null;
    const inst: CardInstance = { uid: u.uid, cardId: u.cardId, owner: u.owner };
    if (dest === 'sentOff') S.sentOff.push(u);
    else if (dest === 'hand') S.hand.push(inst);
    else S.bench.push({ ...inst, injured: dest === 'injury' });
  }
  injure(u: Unit | null): void {
    if (!u || !this.findUnit(u.uid)) return;
    const S = this.sides[u.owner];
    const eq = u.equipment ? this.card(u.equipment) : null;
    if (u.equipment && eq && eq.type === 'equipment' && eq.equipment.shield) {
      S.bench.push(u.equipment);
      u.equipment = null;
      this.say(t('game.log.shinGuards', { player: cardName(u.cardId) }), u.owner, 'warn');
      return;
    }
    this.removeUnit(u, 'injury');
    this.say(t('game.log.injured', { player: cardName(u.cardId) }), u.owner, 'warn');
  }
  recoverInjured(side: Side): void {
    const S = this.sides[side];
    const list = S.bench.filter((c) => c.injured).sort((a, b) => this.card(b).cost - this.card(a).cost);
    const c = list[0];
    if (!c) return;
    S.bench = S.bench.filter((x) => x !== c);
    S.hand.push({ uid: c.uid, cardId: c.cardId, owner: c.owner });
    this.say(t('game.log.recovered', { player: cardName(c.cardId), team: S.name }), side, 'ok');
  }
  /** "Warming up": entered this turn, cannot act yet (Speedy and the Duarte ability skip it). */
  isWarmingUp(u: Unit): boolean {
    return (
      u.enteredTurn === this.turnNo && !this.hasKeyword(u, 'speedy') && this.sides[u.owner].warmUpTurn !== this.turnNo
    );
  }
  coachOf(side: Side): CoachCard | null {
    const id = this.sides[side].coach;
    return id ? (CARDS[id] as CoachCard) : null;
  }
  /** Real cost of a technique (coach Montes discount, Vision on passes). */
  techniqueCost(side: Side, inst: CardInstance, actor: Unit | null = null): number {
    const cd = this.card(inst) as TechniqueCard;
    const S = this.sides[side];
    const co = this.coachOf(side);
    let c = cd.cost;
    if (co && co.coachAbility === 'shotTechniqueDiscount' && !S.coachUsed && cd.technique.subtype === 'shot') c -= 2;
    if (cd.technique.subtype === 'pass' && actor && this.hasKeyword(actor, 'vision')) c -= 1;
    return Math.max(0, c);
  }
  abilityCost(u: Unit, a: { cost: number; pass?: boolean }): number {
    return Math.max(0, a.cost - (a.pass && this.hasKeyword(u, 'vision') ? 1 : 0));
  }
  /** Coach ability activated with a button in the Planning phase (null if the coach has none left). */
  coachAbility(side: Side): { coach: CoachCard; ok: boolean } | null {
    const co = this.coachOf(side);
    const S = this.sides[side];
    if (!co || S.coachUsed || !['instantWarmUp', 'defensiveWall'].includes(co.coachAbility)) return null;
    const ok = !this.over && this.turnSide === side && this.phase === 'planning';
    return { coach: co, ok };
  }
  useCoach(side: Side): boolean {
    const ab = this.coachAbility(side);
    if (!ab || !ab.ok) return false;
    const S = this.sides[side];
    S.coachUsed = true;
    if (ab.coach.coachAbility === 'instantWarmUp') S.warmUpTurn = this.turnNo;
    if (ab.coach.coachAbility === 'defensiveWall') S.wallUntil = this.turnNo + 1;
    this.say(
      t('game.log.coachUsed', { coach: cardName(ab.coach.id), effect: cardText(ab.coach.id).effect ?? '' }),
      side,
      'play',
    );
    return true;
  }
  goalkeeper(side: Side): Unit | null {
    return this.sides[side].lines.GK[0] || null;
  }

  /** Value of a stat with every modifier (abilities, tactics, conditions...). */
  stat(u: Unit | null, stat: Stat, duel: Partial<Duel> | null = null): number {
    return this.statParts(u, stat, duel).v;
  }
  /** Like stat(), with the detail of each modifier, to show it on screen. */
  statParts(u: Unit | null, stat: Stat, duel: Partial<Duel> | null = null): StatBreakdown {
    if (!u) return { base: 1, v: 1, parts: [] };
    const c = this.playerCard(u);
    const base = c.stats[stat] ?? 1;
    const parts: Modifier[] = [];
    const add = (v: number, src: string, cardId?: string) => {
      if (v) parts.push(cardId ? { v, src, cardId } : { v, src });
    };
    const kw = (k: KeywordId) => t(`game.keywords.${k}.name`);
    if (NATURAL_LINE[c.position] !== u.line) add(-1, t('game.modifiers.outOfPosition'));
    const ctxBase = { g: this as GameApi, unit: u, stat, duel };
    // keywords
    if (this.hasKeyword(u, 'poacher') && stat === 'shot' && duel && duel.zone === 3) add(1, kw('poacher'));
    if (this.hasKeyword(u, 'wall') && stat === 'defense' && this.lineUnits(u.owner, u.line).length === 1)
      add(2, kw('wall'));
    if (this.hasKeyword(u, 'targetMan') && stat === 'aerial' && duel && duel.kind === 'header' && duel.atkUnit === u)
      add(2, kw('targetMan'));
    if (this.hasKeyword(u, 'tower') && stat === 'aerial' && duel && duel.kind === 'aerial' && duel.defender === u)
      add(2, kw('tower'));
    if (this.hasKeyword(u, 'setPiece') && stat === 'shot' && duel && ['freeKick', 'penalty'].includes(duel.kind ?? ''))
      add(2, kw('setPiece'));
    if (this.hasKeyword(u, 'reflexes') && stat === 'save' && duel && (duel.longShot || duel.kind === 'header'))
      add(1, kw('reflexes'));
    for (const m of this.lineUnits(u.owner, u.line))
      if (m !== u && this.hasKeyword(m, 'captain') && u.line !== 'GK')
        add(1, t('game.modifiers.captainOf', { player: cardName(m.cardId) }), m.cardId);
    // scripts of players on the pitch
    for (const s of ['A', 'B'] as Side[])
      for (const p of this.allUnits(s)) {
        const pc = this.playerCard(p);
        if (!pc.statMod) continue;
        const v = pc.statMod({ ...ctxBase, self: p, owner: s }) || 0;
        const ability = pc.abilities?.[0];
        if (p === u && ability) add(v, cardText(p.cardId).abilities?.[ability.id]?.name ?? cardName(p.cardId));
        else add(v, cardName(p.cardId), p.cardId);
      }
    for (const s of ['A', 'B'] as Side[])
      for (const tac of this.sides[s].tactics) {
        const sm = this.card(tac).statMod;
        if (sm) add(sm({ ...ctxBase, owner: s }) || 0, cardName(tac.cardId), tac.cardId);
      }
    for (const cd of this.conditionList()) {
      const sm = this.card(cd).statMod;
      if (sm) add(sm({ ...ctxBase, owner: cd.owner }) || 0, cardName(cd.cardId), cd.cardId);
    }
    if (u.equipment) {
      const e = this.card(u.equipment);
      const sm = e.type === 'equipment' ? e.equipment.statMod : undefined;
      if (sm) add(sm(ctxBase) || 0, cardName(u.equipment.cardId), u.equipment.cardId);
    }
    const S = this.sides[u.owner];
    if (S.wallUntil >= this.turnNo && u.line === 'DEF' && stat === 'defense') {
      const co = this.coachOf(u.owner);
      if (co) add(1, t('game.modifiers.coach', { coach: cardName(co.id) }), co.id);
    }
    if (S.tired) add(-1, t('game.modifiers.tired'));
    const v = Math.max(0, base + parts.reduce((a, p) => a + p.v, 0));
    return { base, v, parts };
  }

  // --------------------------------------------------------- playing cards
  canPlay(
    side: Side,
    inst: CardInstance,
    line: Line | PitchZone | null = null,
    target: number | null = null,
  ): PlayCheck {
    const S = this.sides[side];
    const c = this.card(inst);
    if (this.over || this.turnSide !== side || this.phase !== 'planning')
      return { ok: false, why: t('game.why.onlyPlanning') };
    if (c.cost > S.momentum) return { ok: false, why: t('game.why.needMomentum', { n: c.cost }) };
    if (c.type === 'player') {
      if (S.noPlayersTurn === this.turnNo) return { ok: false, why: t('game.why.sentOff') };
      const l = (line as Line | null) || NATURAL_LINE[c.position];
      if (c.position === 'GK' && l !== 'GK') return { ok: false, why: t('game.why.keeperOnlyGoal') };
      if (c.position !== 'GK' && l === 'GK') return { ok: false, why: t('game.why.onlyKeeperInGoal') };
      if (l === 'GK' && S.lines.GK.length) return { ok: false, why: t('game.why.haveKeeper') };
      if (!S.lines[l] || S.lines[l].length >= MAX_PER_LINE) return { ok: false, why: t('game.why.lineFull') };
      if (c.star && this.allUnits(side).some((u) => u.cardId === inst.cardId))
        return { ok: false, why: t('game.why.starOnPitch') };
      return { ok: true, line: l };
    }
    if (c.type === 'tactic' && S.tactics.some((x) => x.cardId === inst.cardId))
      return { ok: false, why: t('game.why.sameTactic') };
    if (c.type === 'tactic' || c.type === 'condition') return { ok: true };
    if (c.type === 'equipment') {
      const ts = this.equipTargets(side, inst);
      if (!ts.length)
        return {
          ok: false,
          why: c.equipment.onlyPosition
            ? t('game.why.needFreeKeeper')
            : c.equipment.unique
              ? t('game.why.uniqueInPlay')
              : t('game.why.needFreePlayer'),
        };
      if (target && !ts.some((u) => u.uid === target)) return { ok: false, why: t('game.why.cannotCarry') };
      return { ok: true };
    }
    if (c.type === 'quick' && c.planning)
      return c.planning.canPlay(this, side) ? { ok: true } : { ok: false, why: t('game.why.noInjured') };
    return {
      ok: false,
      why: c.type === 'technique' ? t('game.why.techniqueTiming') : t('game.why.quickTiming'),
    };
  }

  playCard(side: Side, uid: number, line: Line | PitchZone | null = null, target: number | null = null): boolean {
    const S = this.sides[side];
    const inst = S.hand.find((c) => c.uid === uid);
    if (!inst) return false;
    const chk = this.canPlay(side, inst, line, target);
    if (!chk.ok) return false;
    const c = this.card(inst);
    const name = cardName(inst.cardId);
    S.momentum -= c.cost;
    S.hand = S.hand.filter((x) => x !== inst);
    if (c.type === 'player' && chk.line) {
      const u: Unit = { ...inst, line: chk.line, exhausted: false, enteredTurn: this.turnNo, yellow: 0, flags: {} };
      S.lines[chk.line].push(u);
      const key = NATURAL_LINE[c.position] !== chk.line ? 'game.log.putsPlayerOut' : 'game.log.putsPlayer';
      this.say(t(key, { team: S.name, player: name, line: t(`game.lines.${chk.line}`) }), side, 'play');
    } else if (c.type === 'tactic') {
      S.tactics.push(inst);
      if (S.tactics.length > 3) {
        const old = S.tactics.shift();
        if (old) S.bench.push(old);
      }
      this.say(t('game.log.tactic', { team: S.name, card: name }), side, 'play');
    } else if (c.type === 'condition') {
      const old = this.conditions[c.condition];
      if (old) this.sides[old.owner].bench.push(old);
      this.conditions[c.condition] = inst;
      if (c.condition === 'terrain') {
        this.terrainZone = PITCH_ZONES.includes(line as PitchZone) ? (line as PitchZone) : this.bestTerrainZone(side);
        this.say(
          t('game.log.terrain', { team: S.name, card: name, zone: this.zoneName(this.terrainZone, side) }),
          side,
          'play',
        );
      } else
        this.say(
          t(c.condition === 'weather' ? 'game.log.weather' : 'game.log.stadium', { team: S.name, card: name }),
          side,
          'play',
        );
    } else if (c.type === 'equipment') {
      const u =
        this.allUnits(side).find((x) => x.uid === target) ||
        this.equipTargets(side, inst).sort((a, b) => this.card(b).cost - this.card(a).cost)[0];
      u.equipment = inst;
      this.say(t('game.log.equips', { team: S.name, player: cardName(u.cardId), card: name }), side, 'play');
    } else if (c.type === 'quick' && c.planning) {
      S.bench.push(inst);
      this.say(t('game.log.plays', { team: S.name, card: name }), side, 'play');
      c.planning.play(this, side);
    }
    this.emit();
    return true;
  }

  /** Name of a pitch column seen from a side: DEF, MID or ATT. */
  zoneLine(z: PitchZone, side: Side = 'A'): FieldLine {
    const i = +z[1];
    return FIELD_LINES[side === 'A' ? i : 2 - i];
  }
  zoneName(z: PitchZone, side: Side = 'A'): string {
    const l = this.zoneLine(z, side);
    return l === 'MID'
      ? t('game.zoneMidfield')
      : t('game.zoneOfTeam', { line: t(`game.lines.${l}`), team: this.sides[side].name });
  }
  /** Terrain pays off where the opponent has more players than you. */
  bestTerrainZone(side: Side): PitchZone {
    let best: PitchZone = 'z1';
    let bv = -99;
    for (const z of PITCH_ZONES) {
      let v = 0;
      for (const s of ['A', 'B'] as Side[])
        for (const u of this.allUnits(s)) if (this.zoneOf(u) === z) v += s === side ? -1 : 1;
      if (v > bv) {
        bv = v;
        best = z;
      }
    }
    return best;
  }

  moveUnit(side: Side, uid: number, line: Line): boolean {
    const S = this.sides[side];
    const u = this.allUnits(side).find((x) => x.uid === uid);
    if (
      !u ||
      this.turnSide !== side ||
      this.phase !== 'planning' ||
      S.momentum < 1 ||
      u.line === 'GK' ||
      line === 'GK' ||
      u.line === line
    )
      return false;
    if (S.lines[line].length >= MAX_PER_LINE) return false;
    S.momentum -= 1;
    S.lines[u.line] = S.lines[u.line].filter((x) => x !== u);
    u.line = line;
    S.lines[line].push(u);
    this.say(
      t('game.log.moves', { team: S.name, player: cardName(u.cardId), line: t(`game.lines.${line}`) }),
      side,
      'play',
    );
    return true;
  }

  usableAbilities(side: Side): { unit: Unit; ability: NonNullable<PlayerCard['abilities']>[number]; cost: number }[] {
    const S = this.sides[side];
    if (this.over || this.turnSide !== side || !['planning', 'play'].includes(this.phase)) return [];
    const out = [];
    for (const u of this.allUnits(side))
      for (const a of this.playerCard(u).abilities || []) {
        const cost = this.abilityCost(u, a);
        if (cost <= S.momentum && a.canUse(this, u)) out.push({ unit: u, ability: a, cost });
      }
    return out;
  }

  useAbility(side: Side, uid: number, abilityId: string): boolean {
    const opt = this.usableAbilities(side).find((o) => o.unit.uid === uid && o.ability.id === abilityId);
    if (!opt) return false;
    this.sides[side].momentum -= opt.cost;
    opt.ability.use(this, opt.unit);
    const txt = cardText(opt.unit.cardId).abilities?.[abilityId];
    this.say(
      t('game.log.ability', {
        player: cardName(opt.unit.cardId),
        ability: txt?.name ?? abilityId,
        text: txt?.text ?? '',
      }),
      side,
      'play',
    );
    return true;
  }

  // ------------------------------------------------------- legal actions
  /** The engine picks the best defender of the line (in the paper rules the defending player chooses). */
  defenderFor(defSide: Side, line: Line, stat: Stat, duel: Partial<Duel>): Unit | null {
    let best: Unit | null = null;
    let bv = -1;
    for (const u of this.lineUnits(defSide, line)) {
      const v = this.stat(u, stat, { ...duel, defender: u });
      if (v > bv) {
        bv = v;
        best = u;
      }
    }
    return best;
  }

  actorsFor(side: Side, zone: BallZone): Unit[] {
    const line = ACTOR_LINE[zone];
    const list = this.lineUnits(side, line).filter((u) => !u.exhausted && !this.isWarmingUp(u));
    const carrier = this.carrier && this.carrier.zone === zone ? this.findUnit(this.carrier.uid) : null;
    if (carrier && !list.includes(carrier)) list.unshift(carrier);
    return list;
  }

  /** Every action `side` can take now, with a preview of the duel. */
  legalActions(side: Side): ActionPreview[] {
    if (this.over || this.phase !== 'play' || this.turnSide !== side || this.turnOver || this.busy) return [];
    const S = this.sides[side];
    const out: ActionPreview[] = [];
    if (this.ball.owner !== side) {
      const limit =
        1 +
        S.tactics.reduce((a, tac) => {
          const c = this.card(tac);
          return a + (c.type === 'tactic' ? c.tactic?.extraPress || 0 : 0);
        }, 0);
      if (S.pressUsed >= limit) return [];
      const line = PRESS_LINE[this.ball.zone];
      const actors = this.lineUnits(side, line).filter((u) => !u.exhausted && !this.isWarmingUp(u));
      const cands: (Unit | null)[] = actors.length ? actors : S.restUsed ? [] : [null];
      for (const a of cands) out.push(this.preview({ type: 'press', side, actor: a }));
      return out;
    }
    if (this.setPiece) {
      const sp = this.setPiece;
      const best = (stat: Stat) => {
        let b: Unit | null = null;
        let bv = -1;
        for (const u of this.allUnits(side)) {
          if (u.line === 'GK') continue;
          const v = this.stat(u, stat);
          if (v > bv) {
            bv = v;
            b = u;
          }
        }
        return b;
      };
      if (sp === 'penalty') out.push(this.preview({ type: 'penalty', side, actor: best('shot') }));
      if (sp === 'freeKick') {
        out.push(this.preview({ type: 'freeKick', side, actor: best('shot') }));
        out.push(this.preview({ type: 'freeKickCross', side, actor: best('pass') }));
      }
      if (sp === 'corner') out.push(this.preview({ type: 'cornerCross', side, actor: best('pass') }));
      return out;
    }
    const z = this.ball.zone;
    let actors: (Unit | null)[] = this.actorsFor(side, z);
    if (!actors.length && !S.restUsed) actors = [null];
    for (const a of actors) {
      if (z <= 2) {
        out.push(this.preview({ type: 'pass', side, actor: a }));
        out.push(this.preview({ type: 'dribble', side, actor: a }));
      }
      if (z === 0) out.push(this.preview({ type: 'longBall', side, actor: a }));
      if (z === 2) {
        out.push(this.preview({ type: 'shot', side, actor: a }));
        if (this.headerTargetFor(side, a)) out.push(this.preview({ type: 'cross', side, actor: a }));
      }
      if (z === 3) out.push(this.preview({ type: 'shot', side, actor: a }));
    }
    return out;
  }

  /**
   * The teammate who receives a Pass, named when it is declared: a player of the line
   * where the ball arrives (a Speedy one first, since offside cannot catch them), or the
   * rest of the team (null) when that line is empty.
   */
  passReceiver(d: Duel): Unit | null {
    const step = d.actor?.flags.throughBall ? 2 : 1;
    const line = ACTOR_LINE[Math.min(3, d.zone + step)];
    const mates = this.lineUnits(d.atkSide, line).filter((u) => u !== d.actor);
    return mates.find((u) => this.hasKeyword(u, 'speedy')) ?? mates[0] ?? null;
  }

  /** Best player in attack to head a cross (Target Man can do it while exhausted). */
  headerTargetFor(side: Side, crosser: Unit | null): Unit | null {
    let best: Unit | null = null;
    let bv = -1;
    for (const u of this.lineUnits(side, 'ATT')) {
      if (u === crosser) continue;
      if ((u.exhausted || this.isWarmingUp(u)) && !this.hasKeyword(u, 'targetMan')) continue;
      const v = this.stat(u, 'aerial', { kind: 'aerial', zone: 3, atkUnit: u });
      if (v > bv) {
        bv = v;
        best = u;
      }
    }
    return best;
  }

  /** Builds the duel an action would start (without running it). */
  buildDuel({ type, side, actor }: ActionRequest): Duel {
    const opp = other(side);
    const z = this.ball.zone;
    const d: Duel = {
      kind: type as Duel['kind'],
      type,
      zone: z,
      atkSide: side,
      defSide: opp,
      actor,
      atkUnit: actor,
      atkStat: 'pass',
      defStat: 'defense',
      defender: null,
      atkMods: [],
      defMods: [],
      techs: [],
    };
    switch (type) {
      case 'pass':
        d.atkStat = 'pass';
        d.defLine = DEFENDING_LINE[z];
        break;
      case 'dribble':
        d.atkStat = 'dribble';
        d.defLine = DEFENDING_LINE[z];
        break;
      case 'longBall':
        d.atkStat = 'pass';
        d.defLine = 'DEF';
        d.defStat = 'aerial';
        break;
      case 'shot':
        d.atkStat = 'shot';
        d.defLine = 'GK';
        d.defStat = 'save';
        if (z === 2) {
          d.longShot = true;
          d.defMods.push({ v: 2, src: t('game.modifiers.longShot') });
        }
        break;
      case 'freeKick':
        d.kind = 'freeKick';
        d.atkStat = 'shot';
        d.defLine = 'GK';
        d.defStat = 'save';
        d.zone = 2;
        d.longShot = true;
        d.defMods.push({ v: 1, src: t('game.modifiers.wall') });
        break;
      case 'penalty':
        d.kind = 'penalty';
        d.atkStat = 'shot';
        d.defLine = 'GK';
        d.defStat = 'save';
        d.zone = 3;
        d.atkMods.push({ v: 2, src: t('game.modifiers.penalty') });
        break;
      case 'cross':
      case 'cornerCross':
      case 'freeKickCross': {
        d.kind = 'aerial';
        d.zone = 3;
        d.crosser = actor;
        const target = this.headerTargetFor(side, actor);
        d.atkUnit = target;
        d.atkStat = 'aerial';
        d.defStat = 'aerial';
        const setPieceCross = type === 'cornerCross' || type === 'freeKickCross';
        if (actor && this.stat(actor, 'pass') + (setPieceCross && this.hasKeyword(actor, 'setPiece') ? 1 : 0) >= 4)
          d.atkMods.push({ v: 1, src: t('game.modifiers.accurateCross') });
        // the defence chooses: a defender in the air, or the keeper comes out (AER +1)
        const dd = this.defenderFor(opp, 'DEF', 'aerial', d);
        const gk = this.goalkeeper(opp);
        const dv = dd ? this.stat(dd, 'aerial', { ...d, defender: dd }) : 1;
        const gv = gk ? this.stat(gk, 'aerial', d) + 1 : -1;
        if (gk && gv >= dv + 2) {
          d.defender = gk;
          d.gkOut = true;
          d.defMods.push({ v: 1, src: t('game.modifiers.keeperComesOut') });
        } else d.defender = dd;
        d.defLine = d.gkOut ? 'GK' : 'DEF';
        break;
      }
      case 'press':
        d.atkStat = 'defense';
        d.defStat = 'dribble';
        d.zone = this.ball.zone;
        d.defLine = ACTOR_LINE[this.ball.zone];
        break;
    }
    if (!d.defender && d.kind !== 'aerial' && d.defLine) d.defender = this.defenderFor(opp, d.defLine, d.defStat, d);
    return d;
  }

  totals(d: Duel): DuelTotals {
    const atkBase = d.atkUnit ? this.stat(d.atkUnit, d.atkStat, d) : 1;
    const defBase = d.defender ? this.stat(d.defender, d.defStat, d) : 1;
    const atk = atkBase + d.atkMods.reduce((a, m) => a + m.v, 0);
    const def = defBase + d.defMods.reduce((a, m) => a + m.v, 0);
    return { atk, def, atkBase, defBase };
  }

  defenderName(d: Duel): string {
    return d.defender ? cardName(d.defender.cardId) : d.defLine === 'GK' ? t('game.emptyGoal') : t('game.restOfTeam');
  }

  preview(o: ActionRequest): ActionPreview {
    const d = this.buildDuel(o);
    const tt = this.totals(d);
    const cross = d.kind === 'aerial';
    return {
      type: o.type,
      actor: o.actor ? o.actor.uid : null,
      actorName: this.nameOf(cross ? d.atkUnit : o.actor),
      crosserName: cross ? this.nameOf(o.actor) : null,
      defName: this.defenderName(d),
      atk: tt.atk,
      def: tt.def,
      gkOut: !!d.gkOut,
      longShot: !!d.longShot,
      techs: this.techniqueOptions(o.side, d),
    };
  }

  techniqueOptions(side: Side, d: Duel): TechniqueOption[] {
    const S = this.sides[side];
    const kind = d.type === 'freeKick' || d.type === 'penalty' ? 'shot' : d.kind;
    return S.hand
      .filter((c) => {
        const cd = this.card(c);
        if (cd.type !== 'technique' || this.techniqueCost(side, c, d.atkUnit) > S.momentum) return false;
        return cd.technique.kinds.includes(kind) && cd.technique.req(this, d.atkUnit);
      })
      .map((c) => ({
        uid: c.uid,
        cardId: c.cardId,
        name: cardName(c.cardId),
        cost: this.techniqueCost(side, c, d.atkUnit),
        base: this.card(c).cost,
      }));
  }

  playableQuicks(side: Side, d: Duel): CardInstance[] {
    const S = this.sides[side];
    const role = side === d.atkSide ? 'attack' : 'defense';
    if (d.kind === 'penalty')
      return S.hand.filter((c) => {
        const cd = this.card(c);
        return (
          cd.type === 'quick' &&
          cd.quick.subtype === 'goalkeeper' &&
          role === 'defense' &&
          cd.cost <= S.momentum &&
          cd.quick.canPlay(this, { ...d, kind: 'shot' }, side)
        );
      });
    return S.hand.filter((c) => {
      const cd = this.card(c);
      return cd.type === 'quick' && cd.quick.role === role && cd.cost <= S.momentum && cd.quick.canPlay(this, d, side);
    });
  }

  // ------------------------------------------------------------- running actions
  async act(
    side: Side,
    { type, actor = null, tech = null }: { type: ActionType; actor?: number | null; tech?: number | null },
  ) {
    const opt = this.legalActions(side).find((o) => o.type === type && o.actor === actor);
    if (!opt) return null;
    this.busy = true;
    try {
      const S = this.sides[side];
      const actorU = actor ? this.findUnit(actor) : null;
      const free = SET_PIECE_ACTIONS.includes(type);
      if (free) this.setPiece = null;
      const isCarrier = actorU && this.carrier && this.carrier.uid === actorU.uid;
      if (!actorU && !free) S.restUsed = true;
      if (actorU && !free) actorU.exhausted = true;
      if (isCarrier || !actorU || !this.carrier || this.carrier.uid !== actor) this.carrier = null;
      if (type === 'press') S.pressUsed++;

      const d = this.buildDuel({ type, side, actor: actorU });
      if (tech) {
        const inst = S.hand.find((c) => c.uid === tech);
        const td = inst ? this.card(inst) : null;
        const tc = inst && td && td.type === 'technique' ? this.techniqueCost(side, inst, d.atkUnit) : 99;
        if (inst && td && td.type === 'technique' && tc <= S.momentum && td.technique.req(this, d.atkUnit)) {
          const co = this.coachOf(side);
          if (co && co.coachAbility === 'shotTechniqueDiscount' && !S.coachUsed && td.technique.subtype === 'shot') {
            S.coachUsed = true;
            this.say(
              t('game.log.coachDiscount', { coach: cardName(co.id), card: cardName(inst.cardId) }),
              side,
              'play',
            );
          }
          S.momentum -= tc;
          S.hand = S.hand.filter((c) => c !== inst);
          S.bench.push(inst);
          td.technique.apply(this, d);
          d.techs.push(cardName(inst.cardId));
        }
      }
      if (d.kind === 'aerial') return await this.resolveCross(d);
      return await this.resolveDuel(d);
    } finally {
      this.busy = false;
      this.duel = null;
      this.emit();
    }
  }

  describe(d: Duel): string {
    const verbs: Record<string, string> = {
      pass: t('game.duelVerbs.pass'),
      dribble: t('game.duelVerbs.dribble'),
      shot: d.longShot ? t('game.duelVerbs.longShot') : t('game.duelVerbs.shot'),
      longBall: t('game.duelVerbs.longBall'),
      press: t('game.duelVerbs.press'),
      freeKick: t('game.duelVerbs.freeKick'),
      penalty: t('game.duelVerbs.penalty'),
      aerial: t('game.duelVerbs.aerial'),
      header: t('game.duelVerbs.header'),
    };
    return verbs[d.kind] || d.kind;
  }

  async runWindow(d: Duel): Promise<DuelTotals> {
    this.duel = d;
    const attacker = this.nameOf(d.atkUnit);
    const defender = this.defenderName(d);
    const verb = this.describe(d);
    d.desc = t('game.duelDescription', { attacker, verb, defender });
    const params = { team: this.teamName(d.atkSide), desc: d.desc, techs: d.techs.join(', ') };
    this.say(t(d.techs.length ? 'game.log.duelWith' : 'game.log.duel', params), d.atkSide, 'duel');
    await this.pause();
    let cur = d.defSide;
    let passes = 0;
    let guard = 0;
    while (passes < 2 && guard++ < 20) {
      const opts = this.playableQuicks(cur, d);
      let choice: number | null = null;
      if (opts.length) {
        this.emit();
        choice = await this.ctrl[cur].respond(
          this,
          cur,
          d,
          opts.map((c) => c.uid),
        );
      }
      const inst = choice ? this.sides[cur].hand.find((c) => c.uid === choice) : undefined;
      if (inst && opts.includes(inst)) {
        const cd = this.card(inst);
        this.sides[cur].momentum -= cd.cost;
        this.sides[cur].hand = this.sides[cur].hand.filter((c) => c !== inst);
        this.sides[cur].bench.push(inst);
        if (cd.type === 'quick') cd.quick.apply(this, d, cur);
        this.say(t('game.log.responds', { team: this.teamName(cur), card: cardName(inst.cardId) }), cur, 'play');
        await this.pause();
        passes = 0;
        if (d.offside || d.autoWin) break;
      } else passes++;
      cur = other(cur);
    }
    const tt = this.totals(d);
    d.result = tt;
    d.win = d.autoWin || (!d.offside && tt.atk > tt.def);
    if (d.win && d.yellowIfLose && d.defender) this.yellow(d.defender);
    if (!d.win && d.injureIfLose && d.atkUnit) this.injure(d.atkUnit);
    this.emit();
    return tt;
  }

  yellow(u: Unit | null): void {
    if (!u) return;
    u.yellow = (u.yellow || 0) + 1;
    if (u.yellow >= 2) {
      const S = this.sides[u.owner];
      this.removeUnit(u, 'sentOff');
      if (this.turnSide === u.owner) S.noPlayersTurn = this.turnNo;
      this.say(t('game.log.secondYellow', { player: cardName(u.cardId) }), u.owner, 'warn');
    } else this.say(t('game.log.yellow', { player: cardName(u.cardId) }), u.owner, 'warn');
  }

  loseBall(d: Duel, toZone: BallZone): void {
    this.ball = { owner: d.defSide, zone: toZone };
    this.carrier = null;
    this.turnOver = true;
  }

  scoreText(): string {
    return `${this.score.A}–${this.score.B}`;
  }

  async goal(side: Side, d: Duel | null): Promise<void> {
    this.score[side]++;
    const team = this.teamName(side);
    const score = this.scoreText();
    this.say(t('game.log.goal', { team, score }), side, 'goal', { goal: { team, score } });
    if (d && d.onGoal) d.onGoal(this, side);
    const opp = other(side);
    this.ball = { owner: opp, zone: 1 };
    this.sides[opp].bonus += 1;
    this.carrier = null;
    this.turnOver = true;
    await this.pause(this.delayMs * 2);
    if (this.goldenGoal) this.finish(side, 'goldenGoal');
  }

  async resolveDuel(d: Duel): Promise<{ win: boolean; goal?: boolean; foul?: boolean; d: Duel }> {
    const tt = await this.runWindow(d);
    const result = t('game.log.result', { atk: tt.atk, def: tt.def });
    const toast = { toast: true };
    if (d.offside) {
      this.say(t('game.log.offside', { result }), d.defSide, 'warn');
      this.loseBall(d, 0);
      return { win: false, d };
    }
    if (d.kind === 'press') {
      if (d.win) {
        this.ball = { owner: d.atkSide, zone: mirror(d.zone) };
        this.say(t('game.log.pressWon', { result }), d.atkSide, 'ok');
      } else this.say(t('game.log.pressLost', { team: this.teamName(d.defSide), result }), d.defSide, 'info', toast);
      return { win: !!d.win, d };
    }
    const atkU = d.atkUnit;
    if (SHOT_KINDS.includes(d.kind)) {
      if (d.win) {
        await this.goal(d.atkSide, d);
        return { win: true, goal: true, d };
      }
      const margin = tt.def - tt.atk;
      if (d.kind !== 'penalty' && !d.fromCorner && margin <= 1) {
        const keeper = d.defender ? cardName(d.defender.cardId) : t('game.backupKeeper');
        this.say(t('game.log.savedCorner', { keeper, result }), d.defSide, 'info', toast);
        this.ball = { owner: d.atkSide, zone: 2 };
        this.setPiece = 'corner';
      } else {
        this.say(t('game.log.saved', { result, team: this.teamName(d.defSide) }), d.defSide, 'info', toast);
        this.loseBall(d, 0);
      }
      return { win: false, d };
    }
    if (d.win) {
      const step = d.kind === 'longBall' ? 2 : d.kind === 'pass' && atkU && atkU.flags.throughBall ? 2 : 1;
      if (d.kind === 'pass' && atkU) atkU.flags.throughBall = false;
      const to = (d.kind === 'longBall' ? 2 : Math.min(3, d.zone + step)) as BallZone;
      this.ball = { owner: d.atkSide, zone: to };
      const zone = messages().game.ballZones[to];
      if (d.kind === 'dribble' && atkU) {
        this.carrier = { uid: atkU.uid, zone: to };
        this.say(t('game.log.advanceCarrier', { result, zone, player: cardName(atkU.cardId) }), d.atkSide, 'ok');
      } else this.say(t('game.log.advance', { result, zone }), d.atkSide, 'ok');
      return { win: true, d };
    }
    if (d.foul) {
      this.yellow(d.defender);
      if (d.zone >= 2) {
        this.setPiece = 'freeKick';
        this.say(t('game.log.foulFreeKick', { team: this.teamName(d.atkSide), result }), d.atkSide, 'warn');
      } else this.say(t('game.log.foulKeep', { team: this.teamName(d.atkSide), result }), d.atkSide, 'warn');
      return { win: false, foul: true, d };
    }
    const tackler = d.defender ? cardName(d.defender.cardId) : t('game.restOfTeam');
    this.say(
      t('game.log.tackled', { player: tackler, result, team: this.teamName(d.defSide) }),
      d.defSide,
      'info',
      toast,
    );
    this.loseBall(d, mirror(d.zone));
    return { win: false, d };
  }

  async resolveCross(d: Duel): Promise<{ win: boolean; goal?: boolean; foul?: boolean; d: Duel }> {
    const tt = await this.runWindow(d);
    const result = t('game.log.result', { atk: tt.atk, def: tt.def });
    if (!d.win) {
      if (d.foul) {
        this.yellow(d.defender);
        this.setPiece = 'penalty';
        this.ball = { owner: d.atkSide, zone: 3 };
        this.say(t('game.log.boxFoul', { team: this.teamName(d.atkSide), result }), d.atkSide, 'warn');
        return { win: false, foul: true, d };
      }
      const text = d.gkOut
        ? t('game.log.keeperClaims', { result })
        : t('game.log.cleared', { player: d.defender ? cardName(d.defender.cardId) : t('game.restOfTeam'), result });
      this.say(text, d.defSide, 'info', { toast: true });
      this.loseBall(d, 0);
      return { win: false, d };
    }
    if (d.atkUnit && !d.atkUnit.exhausted) d.atkUnit.exhausted = true;
    this.say(t('game.log.aerialWon', { player: this.nameOf(d.atkUnit), result }), d.atkSide, 'ok');
    await this.pause();
    const gk = d.gkOut ? null : this.goalkeeper(d.defSide);
    const h: Duel = {
      kind: 'header',
      type: 'header',
      zone: 3,
      atkSide: d.atkSide,
      defSide: d.defSide,
      actor: d.atkUnit,
      atkUnit: d.atkUnit,
      atkStat: 'aerial',
      defStat: 'save',
      defender: gk,
      defLine: 'GK',
      atkMods: [],
      defMods: [],
      techs: [],
      // a header from a corner cannot win another corner
      fromCorner: d.type === 'cornerCross',
    };
    if (d.gkOut) this.say(t('game.log.goalEmpty'), d.defSide, 'warn');
    return await this.resolveDuel(h);
  }

  // ---------------------------------------------------------- match flow
  /** Starting goalkeeper: before the opening hand, each side puts a keeper from its deck in goal. */
  placeStartingKeeper(side: Side): void {
    const S = this.sides[side];
    const i = S.deck.findIndex((c) => {
      const cd = this.card(c);
      return cd.type === 'player' && cd.position === 'GK';
    });
    if (i < 0) return;
    const [inst] = S.deck.splice(i, 1);
    S.lines.GK.push({ ...inst, line: 'GK', exhausted: false, enteredTurn: 0, yellow: 0, flags: {} });
    this.say(t('game.log.startingKeeper', { team: S.name, player: cardName(inst.cardId) }), side, 'play');
  }

  /** Both starting keepers, once (the UI places them before the "VS" screen). */
  placeStartingKeepers(): void {
    if (this.keepersPlaced) return;
    this.keepersPlaced = true;
    this.placeStartingKeeper('A');
    this.placeStartingKeeper('B');
  }

  async start(): Promise<void> {
    this.placeStartingKeepers();
    this.draw('A', 7);
    this.draw('B', 7);
    this.ball = { owner: this.firstSide, zone: 1 };
    this.phase = 'mulligan';
    for (const s of [this.firstSide, other(this.firstSide)]) await this.mulliganFor(s);
    this.say(
      t('game.log.kickOff', { team: this.teamName(this.firstSide), mode: t(`game.modes.${this.mode}.name`) }),
      null,
      'info',
    );
    while (!this.over) {
      for (const side of [this.firstSide, other(this.firstSide)]) {
        await this.runTurn(side);
        if (this.over) return;
      }
      if (this.round === HALF_ROUNDS) await this.halftime();
      if (this.round === this.maxRound) {
        if (this.score.A !== this.score.B) {
          this.finish(this.score.A > this.score.B ? 'A' : 'B', 'final');
          return;
        }
        if (this.mode === 'friendly') {
          this.finish(null, 'draw');
          return;
        }
        if (this.mode === 'cup' && this.maxRound === REGULATION_ROUNDS) await this.extraTime();
        else {
          await this.penalties();
          return;
        }
      }
      this.round++;
    }
  }

  /** Mulligan: shuffle the hand back and draw one card less (7 -> 6 -> 5...). Then look at the top card. */
  async mulliganFor(side: Side): Promise<void> {
    const S = this.sides[side];
    const ctrl = this.ctrl[side];
    if (!ctrl.mulligan) return;
    let n = S.hand.length;
    while (n > 4 && (await ctrl.mulligan(this, side, n - 1))) {
      S.deck.push(...S.hand);
      S.hand = [];
      this.shuffle(S.deck);
      n--;
      S.mulligans++;
      this.draw(side, n);
      this.say(t('game.log.mulligan', { team: S.name, n }), side, 'info');
      if (ctrl.scry && S.deck.length) {
        const bottom = await ctrl.scry(this, side, S.deck[0]);
        if (bottom) {
          S.deck.push(S.deck.shift() as CardInstance);
          this.say(t('game.log.scryBottom', { team: S.name }), side, 'info');
        } else this.say(t('game.log.scryTop', { team: S.name }), side, 'info');
      }
    }
  }

  /** Substitutions (halftime and extra time): players go back from the pitch to the hand. */
  async substitutions(max: number): Promise<void> {
    for (const side of [this.firstSide, other(this.firstSide)]) {
      const S = this.sides[side];
      const ctrl = this.ctrl[side];
      if (!ctrl.substitutions || !this.allUnits(side).length) continue;
      this.substitutionsFor = { side, max };
      this.emit();
      const uids = ((await ctrl.substitutions(this, side, max)) || []).slice(0, max);
      this.substitutionsFor = null;
      for (const uid of uids) {
        const u = this.allUnits(side).find((x) => x.uid === uid);
        if (!u) continue;
        this.removeUnit(u, 'hand');
        this.say(t('game.log.substitution', { team: S.name, player: cardName(u.cardId) }), side, 'play');
      }
      if (!uids.length) this.say(t('game.log.noSubstitutions', { team: S.name }), side, 'info');
    }
    this.emit();
  }

  async halftime(): Promise<void> {
    this.phase = 'halftime';
    this.say(t('game.log.halftime'), null, 'info');
    await this.pause(this.delayMs);
    await this.substitutions(2);
    this.draw('A', 1);
    this.draw('B', 1);
    this.ball = { owner: other(this.firstSide), zone: 1 };
    this.carrier = null;
    this.setPiece = null;
    await this.pause(this.delayMs * 2);
  }

  async extraTime(): Promise<void> {
    this.maxRound = REGULATION_ROUNDS + EXTRA_TIME_ROUNDS;
    this.goldenGoal = true;
    this.phase = 'halftime';
    this.say(t('game.log.extraTime'), null, 'info');
    this.draw('A', 1);
    this.draw('B', 1);
    await this.substitutions(1);
    this.ball = { owner: this.firstSide, zone: 1 };
    await this.pause(this.delayMs * 2);
  }

  async runTurn(side: Side): Promise<void> {
    const S = this.sides[side];
    this.turnNo++;
    this.turnSide = side;
    this.turnOver = false;
    this.carrier = null;
    this.setPiece = null;
    for (const u of this.allUnits(side)) {
      u.exhausted = false;
      u.flags = {};
    }
    S.momentum = this.momentumCap() + S.bonus;
    S.bonus = 0;
    const st = this.conditions.stadium;
    const stCard = st ? this.card(st) : null;
    if (
      st &&
      st.owner === side &&
      stCard?.type === 'condition' &&
      stCard.stadium &&
      this.score[side] < this.score[other(side)]
    ) {
      S.momentum += stCard.stadium.comeback;
      this.say(t('game.log.comeback', { card: cardName(st.cardId), team: S.name }), side, 'ok');
    }
    S.pressUsed = 0;
    S.restUsed = false;
    if (this.turnNo !== 1) this.draw(side, 1);
    this.phase = 'planning';
    this.say(t('game.log.turn', { round: this.round, minute: this.minute(), team: S.name }), side, 'turn');
    if (this.turnGate) await this.turnGate(this);
    await this.ctrl[side].turnPhase(this, side, 'planning');
    if (this.over) return;
    this.phase = 'play';
    this.emit();
    await this.ctrl[side].turnPhase(this, side, 'play');
    if (this.over) return;
    this.phase = 'end';
    while (S.hand.length > HAND_LIMIT) {
      S.hand.sort((a, b) => this.card(b).cost - this.card(a).cost);
      const c = S.hand.shift() as CardInstance;
      S.bench.push(c);
      this.say(t('game.log.discard', { team: S.name, card: cardName(c.cardId) }), side, 'info');
    }
    this.emit();
  }

  /** Shootout kick: shot (or 1) plus the cost of the top card of the deck, against save plus the keeper side's top card. */
  penaltyKick(side: Side, shooter: Unit | null, gk: Unit | null) {
    const S = this.sides[side];
    const O = this.sides[other(side)];
    const top = (X: SideState) => {
      const c = X.deck.shift();
      if (c) X.bench.push(c);
      return c ? this.card(c).cost : 0;
    };
    const sc = top(S);
    const gc = top(O);
    const a = (shooter ? this.stat(shooter, 'shot', { kind: 'penalty' }) : 1) + sc;
    const d = (gk ? this.stat(gk, 'save', { kind: 'penalty' }) : 1) + gc;
    return { a, d, goal: a > d, sc, gc };
  }

  async penalties(): Promise<void> {
    this.phase = 'penalties';
    this.say(t('game.log.penalties'), null, 'info');
    const order: Side[] = [other(this.firstSide), this.firstSide];
    const shooters = {} as Record<Side, (Unit | null)[]>;
    for (const s of ['A', 'B'] as Side[]) {
      const list: (Unit | null)[] = this.allUnits(s)
        .filter((u) => u.line !== 'GK')
        .sort((x, y) => this.stat(y, 'shot') - this.stat(x, 'shot'));
      while (list.length < 5) list.push(null);
      shooters[s] = list;
    }
    const pen = { A: 0, B: 0 };
    const taken = { A: 0, B: 0 };
    this.penaltyKicks = { A: [], B: [] };
    let i = 0;
    for (;;) {
      for (const s of order) {
        const list = shooters[s];
        const sh = list[i % list.length];
        const r = this.penaltyKick(s, sh, this.goalkeeper(other(s)));
        taken[s]++;
        if (r.goal) pen[s]++;
        this.penaltyKicks[s].push(r.goal);
        const outcome = r.goal ? t('game.log.penaltyGoal') : t('game.log.penaltyMiss');
        this.say(
          t('game.log.penaltyKick', { player: this.nameOf(sh), team: this.teamName(s), a: r.a, d: r.d, outcome }),
          s,
          r.goal ? 'goal' : 'info',
          r.goal ? {} : { toast: true },
        );
        await this.pause();
        // early decision within the first five
        if (i < 5) {
          const left = (x: Side) => 5 - taken[x];
          if (pen.A > pen.B + left('B') || pen.B > pen.A + left('A')) {
            this.finish(pen.A > pen.B ? 'A' : 'B', 'penalties', pen);
            return;
          }
        }
      }
      i++;
      if (i >= 5 && pen.A !== pen.B) {
        this.finish(pen.A > pen.B ? 'A' : 'B', 'penalties', pen);
        return;
      }
      if (i > 30) {
        this.finish(null, 'draw');
        return;
      }
    }
  }

  finish(winner: Side | null, how: MatchResult['how'], penalties?: { A: number; B: number }): void {
    this.over = true;
    this.phase = 'over';
    this.result = { winner, how, penalties };
    const score = this.scoreText();
    const howText =
      how === 'penalties' && penalties
        ? t('game.log.how.penalties', { score: `${penalties.A}–${penalties.B}` })
        : t(`game.log.how.${how === 'penalties' ? 'final' : how}`);
    this.say(
      winner
        ? t('game.log.winner', { team: this.teamName(winner), how: howText, score })
        : t('game.log.draw', { score }),
      winner,
      'goal',
      { final: true },
    );
    this.emit();
  }
}
