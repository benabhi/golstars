// Card catalog (Base Edition).
// -----------------------------------------------------------------------------
// Each card is DATA + SCRIPTS. Adding a card does not require touching the engine:
// describe it here, add its printed text to every locale (src/i18n/locales/*/cards.ts)
// and, if it has effects, use the hooks:
//
//   statMod(ctx)  -> number. Modifies a stat. ctx = { g, unit, stat, duel, self, owner }
//                    (players: may affect themselves or others; tactics/conditions: global)
//   abilities:   [{ id, cost, canUse(g, unit), use(g, unit) }]
//   technique:   { subtype, kinds, req(g, unit), apply(g, duel) }     played when declaring an action
//   quick:       { subtype, role, canPlay(g, duel, side), apply(g, duel, side) }   played during a duel
//   tactic:      { extraPress }
//   equipment:   { statMod, grants, unique, onlyPosition, shield }
//
// Players carry a `bio` (shirt number, preferred foot, optional youth/veteran tag, height and
// weight). Number, foot, age and weight may be used by abilities; height is flavour.
// Players carry a `nation` (see nations.ts) for national-team effects such as La Selección.
//
// The order of this object defines the printed collector number (001, 002, ...).
// -----------------------------------------------------------------------------
import type {
  CardDef,
  CoachCard,
  ConditionCard,
  EquipmentCard,
  PlayerCard,
  QuickCard,
  StyleId,
  TacticCard,
  TechniqueCard,
} from '../types';
import { cardName } from '../../i18n';

/** A duel modifier caused by a card (shown with the card's name, and highlighted on hover). */
const cardMod = (v: number, cardId: string) => ({ v, src: cardName(cardId), cardId });

export const STYLE_COLORS: Record<StyleId, string> = {
  offensive: '#e63946',
  technical: '#3a86ff',
  defensive: '#2fbf6b',
  fast: '#f2c230',
  rough: '#6b6b80',
  neutral: '#b8ad94',
};

/** Darker companion color of each style (card name banner gradient). */
export const STYLE_COLORS_DARK: Record<StyleId, string> = {
  offensive: '#a4161a',
  technical: '#1d4ea8',
  defensive: '#167a3e',
  fast: '#c48a00',
  rough: '#2a2a36',
  neutral: '#7d735e',
};

type PlayerInput = Omit<PlayerCard, 'type' | 'id' | 'keywords'> & Partial<Pick<PlayerCard, 'keywords'>>;
const player = (o: PlayerInput): Omit<PlayerCard, 'id'> => ({ type: 'player', keywords: [], ...o });

type Draft<T extends CardDef> = T extends CardDef ? Omit<T, 'id'> : never;

const DEFINITIONS = {
  // ------------------------------------------------------------- players
  leo: player({
    nation: 'BRA',
    bio: { number: 10, foot: 'left', age: 'youth', heightCm: 172, weightKg: 68 },
    style: 'offensive',
    cost: 5,
    rarity: 'star',
    position: 'FW',
    star: true,
    art: 'striker',
    artPos: '60% 22%',
    stats: { shot: 6, pass: 3, dribble: 4, defense: 1, aerial: 3 },
    keywords: ['poacher'],
    abilities: [
      {
        id: 'bicycleKick',
        cost: 2,
        canUse: (_g, u) => !u.flags.bicycleKick,
        use: (_g, u) => {
          u.flags.bicycleKick = true;
        },
      },
    ],
    statMod: ({ unit, self, stat, duel }) =>
      unit === self && stat === 'shot' && self?.flags.bicycleKick && duel && duel.kind === 'shot' && duel.zone === 3
        ? 2
        : 0,
  }),
  marco: player({
    nation: 'CHI',
    bio: { number: 8, foot: 'right', heightCm: 176, weightKg: 72 },
    style: 'technical',
    cost: 3,
    rarity: 'silver',
    position: 'MF',
    art: 'midfielder',
    artPos: '45% 20%',
    stats: { shot: 1, pass: 5, dribble: 3, defense: 2, aerial: 2 },
    keywords: ['vision'],
    abilities: [
      {
        id: 'throughBall',
        cost: 1,
        pass: true,
        canUse: (g, u) => !u.flags.throughBall && g.ball.owner === u.owner && g.ball.zone <= 1,
        use: (_g, u) => {
          u.flags.throughBall = true;
        },
      },
    ],
  }),
  ruiz: player({
    nation: 'ARG',
    bio: { number: 1, foot: 'right', age: 'veteran', heightCm: 188, weightKg: 84 },
    style: 'defensive',
    cost: 3,
    rarity: 'gold',
    position: 'GK',
    art: 'goalkeeper',
    artPos: '55% 30%',
    stats: { shot: 1, pass: 2, dribble: 1, defense: 2, aerial: 4, save: 4 },
    keywords: ['reflexes'],
  }),
  benitez: player({
    nation: 'URU',
    bio: { number: 12, foot: 'right', age: 'youth', heightCm: 185, weightKg: 80 },
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    position: 'GK',
    art: 'goalkeeper',
    artPos: '15% 70%',
    stats: { shot: 1, pass: 2, dribble: 1, defense: 1, aerial: 2, save: 3 },
  }),
  ortega: player({
    nation: 'URU',
    bio: { number: 4, foot: 'right', heightCm: 182, weightKg: 79 },
    style: 'defensive',
    cost: 3,
    rarity: 'silver',
    position: 'DF',
    art: 'slide-tackle',
    artPos: '28% 45%',
    stats: { shot: 1, pass: 3, dribble: 1, defense: 4, aerial: 4 },
    keywords: ['wall'],
  }),
  kessler: player({
    nation: 'GER',
    bio: { number: 5, foot: 'right', age: 'veteran', heightCm: 190, weightKg: 88 },
    style: 'defensive',
    cost: 4,
    rarity: 'gold',
    position: 'DF',
    art: 'header',
    artPos: '72% 25%',
    stats: { shot: 2, pass: 3, dribble: 1, defense: 6, aerial: 5 },
    keywords: ['tower'],
  }),
  sosa: player({
    nation: 'ARG',
    bio: { number: 2, foot: 'right', age: 'youth', heightCm: 180, weightKg: 76 },
    style: 'neutral',
    cost: 2,
    rarity: 'bronze',
    position: 'FW',
    art: 'header',
    artPos: '40% 60%',
    stats: { shot: 4, pass: 2, dribble: 1, defense: 1, aerial: 4 },
  }),
  rios: player({
    nation: 'ARG',
    bio: { number: 6, foot: 'left', age: 'veteran', heightCm: 178, weightKg: 73 },
    style: 'technical',
    cost: 4,
    rarity: 'gold',
    position: 'MF',
    art: 'midfielder',
    artPos: '50% 10%',
    stats: { shot: 3, pass: 4, dribble: 4, defense: 3, aerial: 2 },
    keywords: ['captain'],
  }),
  ferran: player({
    nation: 'ESP',
    bio: { number: 11, foot: 'left', age: 'youth', heightCm: 170, weightKg: 64 },
    style: 'fast',
    cost: 2,
    rarity: 'silver',
    position: 'FW',
    art: 'striker',
    artPos: '20% 62%',
    stats: { shot: 4, pass: 2, dribble: 4, defense: 1, aerial: 1 },
    keywords: ['speedy'],
  }),
  torres: player({
    nation: 'ESP',
    bio: { number: 9, foot: 'right', heightCm: 184, weightKg: 81 },
    style: 'offensive',
    cost: 3,
    rarity: 'silver',
    position: 'FW',
    art: 'header',
    artPos: '30% 25%',
    stats: { shot: 4, pass: 3, dribble: 2, defense: 3, aerial: 4 },
    keywords: ['targetMan'],
  }),
  acosta: player({
    nation: 'URU',
    bio: { number: 7, foot: 'right', heightCm: 177, weightKg: 74 },
    style: 'offensive',
    cost: 3,
    rarity: 'silver',
    position: 'MF',
    art: 'duel',
    artPos: '30% 30%',
    stats: { shot: 3, pass: 3, dribble: 4, defense: 3, aerial: 2 },
  }),
  lima: player({
    nation: 'BRA',
    bio: { number: 3, foot: 'left', age: 'veteran', heightCm: 183, weightKg: 78 },
    style: 'technical',
    cost: 3,
    rarity: 'silver',
    position: 'DF',
    art: 'duel',
    artPos: '75% 35%',
    stats: { shot: 1, pass: 4, dribble: 2, defense: 4, aerial: 3 },
    keywords: ['vision'],
  }),
  rocha: player({
    nation: 'MEX',
    bio: { number: 14, foot: 'right', age: 'youth', heightCm: 169, weightKg: 63 },
    style: 'fast',
    cost: 2,
    rarity: 'bronze',
    position: 'MF',
    art: 'huddle',
    artPos: '30% 40%',
    stats: { shot: 2, pass: 3, dribble: 4, defense: 1, aerial: 1 },
    keywords: ['speedy'],
  }),
  prado: player({
    nation: 'ESP',
    bio: { number: 17, foot: 'left', heightCm: 175, weightKg: 69 },
    style: 'fast',
    cost: 2,
    rarity: 'bronze',
    position: 'DF',
    art: 'slide-tackle',
    artPos: '65% 70%',
    stats: { shot: 1, pass: 3, dribble: 3, defense: 2, aerial: 2 },
    keywords: ['speedy'],
  }),
  correa: player({
    nation: 'URU',
    bio: { number: 18, foot: 'right', heightCm: 178, weightKg: 75 },
    style: 'offensive',
    cost: 2,
    rarity: 'bronze',
    position: 'MF',
    art: 'midfielder',
    artPos: '8% 55%',
    stats: { shot: 2, pass: 3, dribble: 3, defense: 2, aerial: 2 },
  }),
  matos: player({
    nation: 'POR',
    bio: { number: 2, foot: 'right', heightCm: 178, weightKg: 73 },
    style: 'technical',
    cost: 2,
    rarity: 'bronze',
    position: 'DF',
    art: 'slide-tackle',
    artPos: '40% 60%',
    stats: { shot: 1, pass: 3, dribble: 2, defense: 4, aerial: 2 },
  }),
  robledo: player({
    nation: 'MEX',
    bio: { number: 19, foot: 'right', age: 'youth', heightCm: 170, weightKg: 65 },
    style: 'fast',
    cost: 2,
    rarity: 'bronze',
    position: 'DF',
    art: 'duel',
    artPos: '60% 65%',
    stats: { shot: 1, pass: 2, dribble: 3, defense: 4, aerial: 1 },
    keywords: ['speedy'],
  }),
  saavedra: player({
    nation: 'CHI',
    bio: { number: 11, foot: 'right', heightCm: 179, weightKg: 74 },
    style: 'technical',
    cost: 2,
    rarity: 'bronze',
    position: 'FW',
    art: 'striker',
    artPos: '90% 75%',
    stats: { shot: 5, pass: 2, dribble: 2, defense: 2, aerial: 2 },
  }),

  // ------------------------------------------------------------- techniques
  meteorShot: {
    type: 'technique',
    style: 'offensive',
    cost: 4,
    rarity: 'gold',
    art: 'striker',
    artPos: '85% 5%',
    technique: {
      subtype: 'shot',
      kinds: ['shot'],
      req: (g, u) => {
        const c = u ? g.card(u) : null;
        return !!c && c.type === 'player' && c.position === 'FW' && (c.stats.shot ?? 1) >= 5;
      },
      apply: (_g, d) => {
        d.atkMods.push(cardMod(4, 'meteorShot'));
        d.onGoal = (gg, side) => gg.draw(side, 1);
      },
    },
  } satisfies Draft<TechniqueCard>,
  lightningDribble: {
    type: 'technique',
    style: 'fast',
    cost: 2,
    rarity: 'silver',
    art: 'midfielder',
    artPos: '92% 25%',
    technique: {
      subtype: 'dribble',
      kinds: ['dribble'],
      req: () => true,
      apply: (_g, d) => d.atkMods.push(cardMod(3, 'lightningDribble')),
    },
  } satisfies Draft<TechniqueCard>,
  silkPass: {
    type: 'technique',
    style: 'technical',
    cost: 2,
    rarity: 'silver',
    art: 'midfielder',
    artPos: '30% 35%',
    technique: {
      subtype: 'pass',
      kinds: ['pass', 'longBall'],
      req: () => true,
      apply: (_g, d) => d.atkMods.push(cardMod(3, 'silkPass')),
    },
  } satisfies Draft<TechniqueCard>,
  nutmeg: {
    type: 'technique',
    style: 'fast',
    cost: 1,
    rarity: 'bronze',
    art: 'duel',
    artPos: '50% 70%',
    technique: {
      subtype: 'dribble',
      kinds: ['dribble'],
      req: () => true,
      apply: (_g, d) => d.atkMods.push(cardMod(2, 'nutmeg')),
    },
  } satisfies Draft<TechniqueCard>,

  // ------------------------------------------------------------- quick plays
  oneTwo: {
    type: 'quick',
    style: 'technical',
    cost: 1,
    rarity: 'bronze',
    art: 'midfielder',
    artPos: '70% 50%',
    quick: {
      subtype: 'attack',
      role: 'attack',
      canPlay: (_g, d) => ['pass', 'longBall'].includes(d.kind),
      apply: (_g, d) => d.atkMods.push(cardMod(2, 'oneTwo')),
    },
  } satisfies Draft<QuickCard>,
  slideTackle: {
    type: 'quick',
    style: 'defensive',
    cost: 1,
    rarity: 'bronze',
    art: 'slide-tackle',
    artPos: '30% 40%',
    quick: {
      subtype: 'defense',
      role: 'defense',
      canPlay: (_g, d) => !!d.defender && d.defender.line !== 'GK' && d.defStat === 'defense',
      apply: (_g, d) => {
        d.defMods.push(cardMod(2, 'slideTackle'));
        d.yellowIfLose = true;
      },
    },
  } satisfies Draft<QuickCard>,
  interception: {
    type: 'quick',
    style: 'defensive',
    cost: 2,
    rarity: 'silver',
    art: 'slide-tackle',
    artPos: '85% 30%',
    quick: {
      subtype: 'defense',
      role: 'defense',
      canPlay: (_g, d) => d.kind === 'pass',
      apply: (_g, d) => d.defMods.push(cardMod(3, 'interception')),
    },
  } satisfies Draft<QuickCard>,
  tacticalFoul: {
    type: 'quick',
    style: 'rough',
    cost: 1,
    rarity: 'bronze',
    art: 'referee',
    artPos: '40% 20%',
    quick: {
      subtype: 'foul',
      role: 'defense',
      canPlay: (_g, d) =>
        !!d.defender &&
        d.defender.line !== 'GK' &&
        !['shot', 'header', 'press', 'freeKick', 'penalty'].includes(d.kind) &&
        !d.foul,
      apply: (_g, d) => {
        d.defMods.push(cardMod(4, 'tacticalFoul'));
        d.foul = true;
      },
    },
  } satisfies Draft<QuickCard>,
  impossibleSave: {
    type: 'quick',
    style: 'defensive',
    cost: 2,
    rarity: 'silver',
    art: 'goalkeeper',
    artPos: '75% 15%',
    quick: {
      subtype: 'goalkeeper',
      role: 'defense',
      canPlay: (_g, d) => ['shot', 'header', 'penalty'].includes(d.kind) && !!d.defender,
      apply: (_g, d) => d.defMods.push(cardMod(3, 'impossibleSave')),
    },
  } satisfies Draft<QuickCard>,
  offsideTrap: {
    type: 'quick',
    style: 'defensive',
    cost: 2,
    rarity: 'silver',
    art: 'referee',
    artPos: '85% 85%',
    quick: {
      subtype: 'defense',
      role: 'defense',
      canPlay: (_g, d) => d.kind === 'pass' && d.zone >= 1,
      apply: (g, d, side) => {
        const receiver = g.passReceiver(d);
        const ok = g.lineUnits(side, 'DEF').length >= 2 && !(receiver && g.hasKeyword(receiver, 'speedy'));
        if (ok) d.offside = true;
        else d.autoWin = true;
      },
    },
  } satisfies Draft<QuickCard>,
  placedShot: {
    type: 'quick',
    style: 'offensive',
    cost: 1,
    rarity: 'bronze',
    art: 'striker',
    artPos: '70% 40%',
    quick: {
      subtype: 'attack',
      role: 'attack',
      canPlay: (_g, d) => ['shot', 'header', 'freeKick', 'penalty'].includes(d.kind),
      apply: (_g, d) => d.atkMods.push(cardMod(2, 'placedShot')),
    },
  } satisfies Draft<QuickCard>,
  shortSprint: {
    type: 'quick',
    style: 'fast',
    cost: 1,
    rarity: 'bronze',
    art: 'huddle',
    artPos: '70% 60%',
    quick: {
      subtype: 'attack',
      role: 'attack',
      canPlay: (_g, d) => ['dribble', 'press'].includes(d.kind),
      apply: (_g, d) => d.atkMods.push(cardMod(2, 'shortSprint')),
    },
  } satisfies Draft<QuickCard>,
  clearance: {
    type: 'quick',
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    art: 'header',
    artPos: '85% 30%',
    quick: {
      subtype: 'defense',
      role: 'defense',
      canPlay: (_g, d) => ['aerial', 'longBall'].includes(d.kind),
      apply: (_g, d) => d.defMods.push(cardMod(2, 'clearance')),
    },
  } satisfies Draft<QuickCard>,

  // ------------------------------------------------------------- tactics
  catenaccio: {
    type: 'tactic',
    style: 'defensive',
    cost: 3,
    rarity: 'silver',
    art: 'coach-montes',
    artPos: '40% 20%',
    statMod: ({ unit, stat, owner }) =>
      unit.owner !== owner
        ? 0
        : unit.line === 'DEF' && stat === 'defense'
          ? 1
          : unit.line === 'ATT' && stat === 'shot'
            ? -1
            : 0,
  } satisfies Draft<TacticCard>,
  nationalTeam: {
    type: 'tactic',
    style: 'neutral',
    cost: 2,
    rarity: 'silver',
    art: 'huddle',
    artPos: '50% 85%',
    statMod: ({ g, unit, owner }) => {
      if (!owner || unit.owner !== owner) return 0;
      const nation = g.card(unit).nation;
      return nation && g.allUnits(owner).filter((u) => g.card(u).nation === nation).length >= 3 ? 1 : 0;
    },
  } satisfies Draft<TacticCard>,
  highBlock: {
    type: 'tactic',
    style: 'fast',
    cost: 2,
    rarity: 'silver',
    art: 'coach-montes',
    artPos: '75% 70%',
    // checked when your Play phase starts: is the ball in the rival's Defensa?
    tactic: { extraPress: (g, side) => (g.ball.owner !== side && g.ball.zone === 0 ? 1 : 0) },
  } satisfies Draft<TacticCard>,
  shortPassing: {
    type: 'tactic',
    style: 'technical',
    cost: 2,
    rarity: 'silver',
    art: 'midfielder',
    artPos: '55% 75%',
    statMod: ({ unit, stat, owner }) => (unit.owner === owner && unit.line === 'MID' && stat === 'pass' ? 1 : 0),
  } satisfies Draft<TacticCard>,

  // ------------------------------------------------------------- conditions
  heavyRain: {
    type: 'condition',
    condition: 'weather',
    style: 'neutral',
    cost: 2,
    rarity: 'silver',
    art: 'header',
    artPos: '50% 95%',
    statMod: ({ stat }) => (stat === 'dribble' ? -1 : 0),
  } satisfies Draft<ConditionCard>,
  headwind: {
    type: 'condition',
    condition: 'weather',
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    art: 'stadium',
    artPos: '30% 20%',
    statMod: ({ unit, stat, duel }) =>
      duel &&
      duel.atkUnit === unit &&
      ((stat === 'aerial' && ['aerial', 'header'].includes(duel.kind ?? '')) ||
        (stat === 'pass' && duel.kind === 'longBall'))
        ? -1
        : 0,
  } satisfies Draft<ConditionCard>,
  packedStadium: {
    type: 'condition',
    condition: 'stadium',
    style: 'neutral',
    cost: 2,
    rarity: 'silver',
    art: 'stadium',
    artPos: '70% 60%',
    stadium: { comeback: 1 },
  } satisfies Draft<ConditionCard>,
  mud: {
    type: 'condition',
    condition: 'terrain',
    style: 'neutral',
    cost: 2,
    rarity: 'bronze',
    art: 'slide-tackle',
    artPos: '50% 90%',
    statMod: ({ g, unit, stat }) =>
      ['dribble', 'pass'].includes(stat) && g.terrainZone && g.zoneOf(unit) === g.terrainZone ? -1 : 0,
  } satisfies Draft<ConditionCard>,

  // ------------------------------------------------------------- equipment
  // Played in your Planning phase on one of your players (max. 1 per player).
  // If the player leaves the pitch, the equipment goes to the bench.
  studdedBoots: {
    type: 'equipment',
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    art: 'duel',
    artPos: '50% 95%',
    equipment: { statMod: ({ stat }) => (stat === 'dribble' ? 1 : 0) },
  } satisfies Draft<EquipmentCard>,
  captainArmband: {
    type: 'equipment',
    style: 'neutral',
    cost: 2,
    rarity: 'silver',
    art: 'huddle',
    artPos: '50% 55%',
    equipment: { grants: ['captain'], unique: true },
  } satisfies Draft<EquipmentCard>,
  shinGuards: {
    type: 'equipment',
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    art: 'slide-tackle',
    artPos: '20% 80%',
    equipment: { shield: true },
  } satisfies Draft<EquipmentCard>,
  goalkeeperGloves: {
    type: 'equipment',
    style: 'defensive',
    cost: 1,
    rarity: 'bronze',
    art: 'goalkeeper',
    artPos: '60% 40%',
    equipment: { onlyPosition: 'GK', statMod: ({ stat }) => (stat === 'save' ? 1 : 0) },
  } satisfies Draft<EquipmentCard>,

  // ------------------------------------------------------------- injuries
  collision: {
    type: 'quick',
    style: 'neutral',
    cost: 1,
    rarity: 'silver',
    art: 'duel',
    artPos: '50% 40%',
    quick: {
      subtype: 'defense',
      role: 'defense',
      injures: true,
      canPlay: (_g, d) =>
        !!d.defender && d.defender.line !== 'GK' && !!d.atkUnit && ['dribble', 'aerial'].includes(d.kind),
      apply: (_g, d) => {
        d.defMods.push(cardMod(1, 'collision'));
        d.injureIfLose = true;
      },
    },
  } satisfies Draft<QuickCard>,
  recovery: {
    type: 'quick',
    style: 'neutral',
    cost: 1,
    rarity: 'bronze',
    art: 'huddle',
    artPos: '20% 30%',
    quick: { subtype: 'planning', role: 'planning', canPlay: () => false, apply: () => {} },
    planning: {
      canPlay: (g, side) => g.sides[side].bench.some((c) => g.card(c).type === 'player'),
      play: (g, side) => g.recoverPlayer(side),
    },
  } satisfies Draft<QuickCard>,

  // ------------------------------------------------------------- coaches
  // The coach starts on the table and does not count towards the 40 cards. It defines the
  // two styles of the deck (plus Neutral) and has a once-per-match ability:
  //   shotTechniqueDiscount  triggers by itself when a Shot technique is played
  //   instantWarmUp / defensiveWall  activated with a button in your Planning phase
  montes: {
    type: 'coach',
    styles: ['offensive', 'technical'],
    style: 'offensive',
    cost: 0,
    rarity: 'gold',
    nation: 'ARG',
    art: 'coach-montes',
    artPos: '45% 18%',
    coachAbility: 'shotTechniqueDiscount',
    deck: {
      leo: 1,
      torres: 2,
      acosta: 2,
      marco: 2,
      rios: 2,
      lima: 2,
      matos: 2,
      correa: 2,
      benitez: 2,
      meteorShot: 3,
      silkPass: 2,
      oneTwo: 3,
      placedShot: 2,
      clearance: 2,
      collision: 2,
      recovery: 1,
      shortPassing: 1,
      nationalTeam: 1,
      packedStadium: 1,
      heavyRain: 1,
      mud: 1,
      studdedBoots: 1,
      captainArmband: 1,
      shinGuards: 1,
    },
  } satisfies Draft<CoachCard>,
  duarte: {
    type: 'coach',
    styles: ['offensive', 'fast'],
    style: 'fast',
    cost: 0,
    rarity: 'gold',
    nation: 'BRA',
    art: 'coach-duarte',
    artPos: '50% 15%',
    coachAbility: 'instantWarmUp',
    deck: {
      leo: 1,
      torres: 2,
      acosta: 1,
      ferran: 3,
      rocha: 3,
      prado: 2,
      robledo: 2,
      benitez: 2,
      meteorShot: 3,
      lightningDribble: 2,
      nutmeg: 2,
      placedShot: 2,
      shortSprint: 2,
      clearance: 2,
      collision: 2,
      recovery: 1,
      highBlock: 1,
      nationalTeam: 1,
      headwind: 1,
      mud: 1,
      studdedBoots: 2,
      captainArmband: 1,
      shinGuards: 1,
    },
  } satisfies Draft<CoachCard>,
  castro: {
    type: 'coach',
    styles: ['defensive', 'technical'],
    style: 'defensive',
    cost: 0,
    rarity: 'gold',
    nation: 'URU',
    art: 'coach-castro',
    artPos: '52% 12%',
    coachAbility: 'defensiveWall',
    deck: {
      ruiz: 2,
      ortega: 2,
      kessler: 2,
      marco: 2,
      rios: 2,
      lima: 2,
      saavedra: 3,
      sosa: 2,
      silkPass: 2,
      slideTackle: 2,
      interception: 2,
      impossibleSave: 2,
      offsideTrap: 1,
      oneTwo: 2,
      collision: 2,
      recovery: 1,
      catenaccio: 1,
      shortPassing: 1,
      nationalTeam: 1,
      heavyRain: 1,
      mud: 1,
      studdedBoots: 1,
      captainArmband: 1,
      shinGuards: 1,
      goalkeeperGloves: 1,
    },
  } satisfies Draft<CoachCard>,
} satisfies Record<string, Draft<CardDef>>;

export type CardId = keyof typeof DEFINITIONS;

/** Every card by id (the id is copied into each definition). */
export const CARDS: Record<string, CardDef> = Object.fromEntries(
  Object.entries(DEFINITIONS).map(([id, def]) => [id, { ...def, id } as CardDef]),
);

export const COACHES: Record<string, CoachCard> = Object.fromEntries(
  Object.values(CARDS)
    .filter((c): c is CoachCard => c.type === 'coach')
    .map((c) => [c.id, c]),
);

/** Printed collector number of each card (001/180 ...). */
export const CARD_NUMBER: Record<string, string> = Object.fromEntries(
  Object.keys(CARDS).map((k, i) => [k, String(i + 1).padStart(3, '0')]),
);
