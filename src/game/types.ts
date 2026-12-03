// Shared types for the rules engine, the card catalog and the AI.
// Nothing in src/game depends on the user interface.

/** The two sides of a match. "A" is the local player, "B" the opponent. */
export type Side = 'A' | 'B';

/** Lines of a team on the pitch. GK is the goal (only goalkeepers). */
export type Line = 'DEF' | 'MID' | 'ATT' | 'GK';
/** Lines where outfield players can be placed. */
export type FieldLine = Exclude<Line, 'GK'>;

/** Printed position of a player card. */
export type Position = 'DF' | 'MF' | 'FW' | 'GK';

export type Stat = 'shot' | 'pass' | 'dribble' | 'defense' | 'aerial' | 'save';

export type StyleId = 'offensive' | 'technical' | 'defensive' | 'fast' | 'rough' | 'neutral';

export type Rarity = 'bronze' | 'silver' | 'gold' | 'star';

export type KeywordId =
  'poacher' | 'wall' | 'speedy' | 'vision' | 'captain' | 'targetMan' | 'tower' | 'setPiece' | 'reflexes';

export type CardType = 'player' | 'technique' | 'quick' | 'tactic' | 'condition' | 'equipment' | 'coach';

/** Shared conditions: one of each can be in play at a time. */
export type ConditionKind = 'stadium' | 'weather' | 'terrain';

/** Physical column of the pitch, seen from side A: z0 = A's defence, z1 = midfield, z2 = A's attack. */
export type PitchZone = 'z0' | 'z1' | 'z2';

/** Ball zone from the point of view of the side that owns it: 0 own defence, 1 midfield, 2 attack, 3 box. */
export type BallZone = 0 | 1 | 2 | 3;

export type ActionType =
  | 'pass'
  | 'dribble'
  | 'longBall'
  | 'shot'
  | 'cross'
  | 'press'
  | 'freeKick'
  | 'penalty'
  | 'cornerCross'
  | 'freeKickCross';

/** What a duel actually is once built (crosses become aerial duels, then headers). */
export type DuelKind = Exclude<ActionType, 'cross' | 'cornerCross' | 'freeKickCross'> | 'aerial' | 'header';

export type SetPiece = 'penalty' | 'freeKick' | 'corner';

export type MatchMode = 'friendly' | 'knockout' | 'cup';

export type Phase = 'setup' | 'mulligan' | 'planning' | 'play' | 'end' | 'halftime' | 'penalties' | 'over';

export type LogKind = 'info' | 'play' | 'duel' | 'ok' | 'warn' | 'goal' | 'turn';

export type Foot = 'right' | 'left' | 'both';
export type AgeTag = 'youth' | 'veteran';

/** Player profile printed on the card. Number, foot, age and weight may be used by abilities. */
export interface PlayerBio {
  number: number;
  foot: Foot;
  age?: AgeTag;
  heightCm: number;
  weightKg?: number;
}

// ---------------------------------------------------------------- instances

/** A physical copy of a card in a deck, hand or pile. */
export interface CardInstance {
  uid: number;
  cardId: string;
  owner: Side;
  /** Only in the bench: the player was injured (Recovery can bring them back). */
  injured?: boolean;
}

/** A player card on the pitch. */
export interface Unit extends CardInstance {
  line: Line;
  exhausted: boolean;
  enteredTurn: number;
  yellow: number;
  flags: Record<string, boolean>;
  equipment?: CardInstance | null;
}

export interface SideState {
  name: string;
  deck: CardInstance[];
  hand: CardInstance[];
  bench: CardInstance[];
  sentOff: CardInstance[];
  lines: Record<Line, Unit[]>;
  tactics: CardInstance[];
  momentum: number;
  bonus: number;
  pressUsed: number;
  /** Presses allowed this turn (1 plus tactics), set when the Play phase starts. */
  pressLimit: number;
  restUsed: boolean;
  coach: string | null;
  coachUsed: boolean;
  warmUpTurn: number;
  wallUntil: number;
  noPlayersTurn: number;
  mulligans: number;
  tired?: boolean;
}

export interface Ball {
  owner: Side;
  zone: BallZone;
}

export interface Carrier {
  uid: number;
  zone: BallZone;
}

/** One modifier of a stat or of a duel total. `cardId` points at the card that causes it (to highlight it). */
export interface Modifier {
  v: number;
  src: string;
  cardId?: string;
}

export interface StatBreakdown {
  base: number;
  v: number;
  parts: Modifier[];
}

export interface Duel {
  kind: DuelKind;
  type: ActionType | 'header';
  zone: BallZone;
  atkSide: Side;
  defSide: Side;
  actor: Unit | null;
  atkUnit: Unit | null;
  crosser?: Unit | null;
  atkStat: Stat;
  defStat: Stat;
  defender: Unit | null;
  defLine?: Line;
  atkMods: Modifier[];
  defMods: Modifier[];
  techs: string[];
  longShot?: boolean;
  gkOut?: boolean;
  desc?: string;
  result?: DuelTotals;
  win?: boolean;
  // set by quick plays and techniques
  offside?: boolean;
  autoWin?: boolean;
  foul?: boolean;
  /** A header from a corner: it cannot win another corner. */
  fromCorner?: boolean;
  yellowIfLose?: boolean;
  injureIfLose?: boolean;
  onGoal?: (g: GameApi, side: Side) => void;
}

export interface DuelTotals {
  atk: number;
  def: number;
  atkBase: number;
  defBase: number;
}

export interface TechniqueOption {
  uid: number;
  cardId: string;
  name: string;
  cost: number;
  base: number;
}

/** A legal action with a preview of the duel it would start. */
export interface ActionPreview {
  type: ActionType;
  actor: number | null;
  actorName: string;
  crosserName: string | null;
  defName: string;
  atk: number;
  def: number;
  gkOut: boolean;
  longShot: boolean;
  techs: TechniqueOption[];
}

export interface LogEntry {
  n: number;
  text: string;
  side: Side | null;
  kind: LogKind;
  round: number;
  /** The entry reports a duel result and deserves a toast. */
  toast?: boolean;
  /** Goal details, used by the goal celebration. */
  goal?: { team: string; score: string };
  /** The final whistle (logged with the goal style, but it is not a goal). */
  final?: boolean;
}

export interface PlayCheck {
  ok: boolean;
  why?: string;
  line?: Line;
}

export interface MatchResult {
  winner: Side | null;
  how: 'final' | 'draw' | 'goldenGoal' | 'penalties';
  penalties?: { A: number; B: number };
}

/**
 * The part of the engine that card scripts use. Declared here (and implemented by `Game`)
 * so that the card catalog does not import the engine.
 */
export interface GameApi {
  terrainZone: PitchZone | null;
  ball: Ball;
  sides: Record<Side, SideState>;
  card(x: string | CardInstance): CardDef;
  allUnits(side: Side): Unit[];
  lineUnits(side: Side, line: Line): Unit[];
  hasKeyword(u: Unit | null | undefined, kw: KeywordId): boolean;
  passReceiver(d: Duel): Unit | null;
  zoneOf(u: Unit | null): PitchZone | null;
  draw(side: Side, n?: number): void;
  /** Returns the most expensive player card of the bench to the hand. */
  recoverPlayer(side: Side): void;
}

// ---------------------------------------------------------------- card definitions

export interface StatModContext {
  g: GameApi;
  unit: Unit;
  stat: Stat;
  duel: Partial<Duel> | null;
  /** Player scripts: the player that carries the script. */
  self?: Unit;
  /** Owner of the card that carries the script. */
  owner?: Side;
}

export type StatMod = (ctx: StatModContext) => number;

export interface Ability {
  id: string;
  cost: number;
  /** The ability affects passes (Vision makes it cheaper). */
  pass?: boolean;
  canUse: (g: GameApi, u: Unit) => boolean;
  use: (g: GameApi, u: Unit) => void;
}

export type TechniqueSubtype = 'shot' | 'dribble' | 'pass';
export type QuickSubtype = 'attack' | 'defense' | 'foul' | 'goalkeeper' | 'planning';
export type QuickRole = 'attack' | 'defense' | 'planning';

export interface TechniqueDef {
  subtype: TechniqueSubtype;
  kinds: DuelKind[];
  req: (g: GameApi, u: Unit | null) => boolean;
  apply: (g: GameApi, d: Duel) => void;
}

export interface QuickDef {
  subtype: QuickSubtype;
  role: QuickRole;
  /** The play can injure the attacker (the AI uses it even when already winning). */
  injures?: boolean;
  canPlay: (g: GameApi, d: Duel, side: Side) => boolean;
  apply: (g: GameApi, d: Duel, side: Side) => void;
}

export interface PlanningDef {
  canPlay: (g: GameApi, side: Side) => boolean;
  play: (g: GameApi, side: Side) => void;
}

export interface EquipmentDef {
  statMod?: StatMod;
  grants?: KeywordId[];
  unique?: boolean;
  onlyPosition?: Position;
  shield?: boolean;
}

export type CoachAbilityKind = 'shotTechniqueDiscount' | 'instantWarmUp' | 'defensiveWall';

interface CardBase {
  id: string;
  type: CardType;
  style: StyleId;
  cost: number;
  rarity: Rarity;
  /** Illustration file name in public/images/art (without extension). */
  art: string;
  artPos?: string;
  /** Country code (see nations.ts). */
  nation?: string;
  star?: boolean;
  statMod?: StatMod;
}

export interface PlayerCard extends CardBase {
  type: 'player';
  position: Position;
  stats: Partial<Record<Stat, number>>;
  keywords: KeywordId[];
  bio?: PlayerBio;
  abilities?: Ability[];
}

export interface TechniqueCard extends CardBase {
  type: 'technique';
  technique: TechniqueDef;
}

export interface QuickCard extends CardBase {
  type: 'quick';
  quick: QuickDef;
  planning?: PlanningDef;
}

export interface TacticCard extends CardBase {
  type: 'tactic';
  /** extraPress: extra Presses this turn, checked when the Play phase starts. */
  tactic?: { extraPress?: (g: GameApi, side: Side) => number };
}

export interface ConditionCard extends CardBase {
  type: 'condition';
  condition: ConditionKind;
  stadium?: { comeback: number };
}

export interface EquipmentCard extends CardBase {
  type: 'equipment';
  equipment: EquipmentDef;
}

export interface CoachCard extends CardBase {
  type: 'coach';
  styles: [StyleId, StyleId];
  coachAbility: CoachAbilityKind;
  deck: Record<string, number>;
}

export type CardDef = PlayerCard | TechniqueCard | QuickCard | TacticCard | ConditionCard | EquipmentCard | CoachCard;

export interface DeckList {
  coach: string | null;
  cards: Record<string, number>;
}
