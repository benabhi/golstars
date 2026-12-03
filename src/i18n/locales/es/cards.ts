// Spanish: printed text of every card (name, rules text, flavor and abilities).
// The card mechanics live in src/game/cards/catalog.ts under the same ids.

export interface CardText {
  name: string;
  text?: string;
  flavor?: string;
  /** Coaches: the effect without the "once per match" preamble (used in the log and the panel). */
  effect?: string;
  abilities?: Record<string, { name: string; text: string }>;
}

export const cards: Record<string, CardText> = {
  // ------------------------------- players
  leo: {
    name: 'Leo Brasa',
    flavor: 'Cuando la pelota quema, él la quiere más.',
    abilities: {
      bicycleKick: { name: 'Chilena de Fuego', text: 'El próximo Tiro desde el Área de Leo en este turno suma +2.' },
    },
  },
  marco: {
    name: 'Marco Vidal',
    flavor: 'Ve el pase antes de que exista.',
    abilities: {
      throughBall: {
        name: 'Pase Filtrado',
        text: 'Marco hace un Pase desde el Medio o desde tu Defensa. Si gana, la pelota avanza dos zonas.',
      },
    },
  },
  ruiz: { name: '“Gato” Ruiz', flavor: 'Vuela de palo a palo sin mirar.' },
  benitez: { name: '“Pato” Benítez', flavor: 'El suplente de siempre. Nunca falla al entrenamiento.' },
  ortega: { name: 'Diego Ortega', flavor: 'Por acá no pasa nadie.' },
  kessler: { name: 'Lucas Kessler', flavor: 'Gana todas por arriba.' },
  sosa: { name: 'Bruno Sosa', flavor: 'Sin lujos, sin errores.' },
  rios: { name: 'Mateo Ríos', flavor: 'Ordena al equipo con la mirada.' },
  ferran: { name: 'Nico Ferrán', flavor: 'Cuando lo ves, ya pasó.' },
  torres: { name: 'Iván Torres', flavor: 'Su mejor pie es la cabeza.' },
  acosta: { name: 'Santi Acosta', flavor: 'Llega desde atrás cuando nadie lo mira.' },
  lima: { name: 'Héctor Lima', flavor: 'Sale jugando aunque lo presionen tres.' },
  rocha: { name: 'Kevin Rocha', flavor: 'Primero corre, después piensa. Y le sale bien.' },
  prado: { name: 'Álex Prado', flavor: 'Lateral de ida y vuelta, sin escalas.' },
  correa: { name: 'Matías Correa', flavor: 'Llega, patea y vuelve a llegar.' },
  matos: { name: 'Rui Matos', flavor: 'Lateral que sale tocando.' },
  robledo: { name: 'Iván Robledo', flavor: 'Entra en el minuto setenta y cambia el partido.' },
  saavedra: {
    name: 'Joaquín Saavedra',
    flavor: 'No corre mucho. No le hace falta: siempre está donde cae la pelota.',
  },

  // ------------------------------- techniques
  meteorShot: {
    name: 'Tiro Meteoro',
    text: 'Requisito: un Delantero con TIR 5 o más. Ese Tiro suma +4. Si es gol, robás una carta.',
    flavor: 'No se ataja. Se esquiva.',
  },
  lightningDribble: {
    name: 'Gambeta Relámpago',
    text: 'Jugala al declarar un Regate. Ese Regate suma +3.',
    flavor: 'Un amague, dos, y adiós.',
  },
  silkPass: {
    name: 'Pase de Seda',
    text: 'Jugala al declarar un Pase o un Pelotazo. Ese pase suma +3.',
    flavor: 'La pelota llega como un regalo.',
  },
  nutmeg: {
    name: 'Caño',
    text: 'Jugala al declarar un Regate. Ese Regate suma +2.',
    flavor: 'Entre las piernas, y que se dé vuelta.',
  },

  // ------------------------------- quick plays
  oneTwo: {
    name: 'Pared',
    text: 'Jugala en un duelo de Pase o Pelotazo en el que ataques: +2.',
    flavor: 'Tocá y andá.',
  },
  slideTackle: {
    name: 'Barrida',
    text: 'Jugala cuando defiendas un duelo con un jugador de campo: +2. Si igual perdés el duelo, tu jugador recibe una amarilla.',
    flavor: 'Al piso, con todo.',
  },
  interception: {
    name: 'Anticipo',
    text: 'Jugala cuando defiendas un Pase: +3.',
    flavor: 'Llegó antes que la pelota.',
  },
  tacticalFoul: {
    name: 'Falta Táctica',
    text: 'Falta. Jugala cuando defienda un jugador de campo tuyo (no en una Presión, un Tiro ni un cabezazo): +4. Si ganás el duelo, el rival conserva la pelota (tiro libre si fue en su Ataque, penal si fue en el Área). Tu jugador recibe amarilla.',
    flavor: 'Cortar el avance tiene precio.',
  },
  impossibleSave: {
    name: 'Estirada Imposible',
    text: 'Arquero. Jugala cuando tu arquero defienda un Tiro, un cabezazo o un penal: +3 ATJ.',
    flavor: 'Imposible no es una palabra que conozca.',
  },
  offsideTrap: {
    name: 'Trampa del Offside',
    text: 'Jugala cuando el rival haga un Pase hacia su Ataque o al Área. Si tenés 2 o más jugadores en tu Defensa y el receptor no tiene Veloz, el Pase se anula y recuperás la pelota en tu Defensa. Si no, el Pase tiene éxito.',
    flavor: '¡Bandera arriba!',
  },
  placedShot: {
    name: 'Remate Colocado',
    text: 'Jugala en un Tiro o un cabezazo en el que ataques: +2.',
    flavor: 'Fuerte no. Al palo.',
  },
  shortSprint: {
    name: 'Pique Corto',
    text: 'Jugala en un Regate o una Presión en la que ataques: +2.',
    flavor: 'Tres metros. Le alcanzan.',
  },
  clearance: {
    name: 'Despeje',
    text: 'Jugala cuando defiendas el duelo aéreo de un Centro o un Pelotazo: +2.',
    flavor: 'Lejos, a la tribuna si hace falta.',
  },

  // ------------------------------- tactics
  catenaccio: {
    name: 'Catenaccio',
    text: 'Tus jugadores en Defensa tienen +1 DEF. Tus jugadores en Ataque tienen −1 TIR.',
    flavor: 'Primero, no perder.',
  },
  nationalTeam: {
    name: 'La Selección',
    text: 'Si tenés 3 o más jugadores del mismo país en cancha, esos jugadores tienen +1 en todos sus stats.',
    flavor: 'Once camisetas, una sola bandera.',
  },
  highBlock: {
    name: 'Bloque Alto',
    text: 'Si al empezar tu fase de Juego la pelota está en la Defensa rival, podés hacer una Presión extra en este turno.',
    flavor: 'Defender empieza en el área de enfrente.',
  },
  shortPassing: {
    name: 'Toque y Toque',
    text: 'Tus jugadores en Medio tienen +1 PAS.',
    flavor: 'Que la pelota corra, no los jugadores.',
  },

  // ------------------------------- conditions
  heavyRain: {
    name: 'Lluvia Torrencial',
    text: 'Todos los jugadores tienen −1 REG.',
    flavor: 'La pelota no corre: flota.',
  },
  headwind: {
    name: 'Viento en Contra',
    text: 'Los Centros, cabezazos y Pelotazos tienen −1 para el que ataca.',
    flavor: 'La pelota vuelve como un bumerán.',
  },
  packedStadium: {
    name: 'Estadio Lleno',
    text: 'Al inicio de tu turno, si vas perdiendo, ganás 1 de Momentum extra.',
    flavor: 'Cuando el equipo se cae, la tribuna lo levanta.',
  },
  mud: {
    name: 'Barro',
    text: 'Elegí una zona de la cancha. Los jugadores de los dos equipos en esa zona tienen −1 REG y −1 PAS.',
    flavor: 'Ahí la pelota no rueda: se hunde.',
  },

  // ------------------------------- equipment
  studdedBoots: {
    name: 'Botines de Clavos',
    text: 'El jugador equipado tiene +1 REG.',
    flavor: 'Agarre firme, giro rápido.',
  },
  captainArmband: {
    name: 'Banda de Capitán',
    text: 'El jugador equipado tiene Capitán. Solo puede haber una Banda de Capitán en la cancha, contando los dos equipos.',
    flavor: 'El brazalete pesa más que la camiseta.',
  },
  shinGuards: {
    name: 'Canilleras',
    text: 'La primera vez que el jugador equipado se fuera a lesionar, no se lesiona: mandá las Canilleras al Banco.',
    flavor: 'Hoy le salvaron la temporada.',
  },
  goalkeeperGloves: {
    name: 'Guantes de Arquero',
    text: 'Solo un arquero. El arquero equipado tiene +1 ATJ.',
    flavor: 'Las manos más seguras del estadio.',
  },

  // ------------------------------- injuries
  collision: {
    name: 'Choque',
    text: 'Jugala cuando defiendas con un jugador de campo un Regate o un duelo aéreo: +1. Si ganás el duelo, el atacante se lesiona y va al Banco de su dueño.',
    flavor: 'Nadie quería que pasara. Pero pasó.',
  },
  recovery: {
    name: 'Recuperación',
    text: 'Jugala en tu Pizarra: devolvé a tu mano una carta de jugador de tu Banco.',
    flavor: 'Kinesiología, hielo y ganas de volver.',
  },

  // ------------------------------- coaches
  montes: {
    name: 'Víctor Montes',
    text: 'Una vez por partido: cuando juegues una Técnica de Tiro, cuesta 2 menos.',
    effect: 'cuando juegues una Técnica de Tiro, cuesta 2 menos.',
    flavor: 'Ataque, ataque y después vemos.',
  },
  duarte: {
    name: 'Rafa Duarte',
    text: 'Una vez por partido, en tu Pizarra: los jugadores que bajaste este turno pueden actuar ya (no entran en calor).',
    effect: 'los jugadores que bajaste este turno pueden actuar ya (no entran en calor).',
    flavor: 'Al que entra, la pelota enseguida.',
  },
  castro: {
    name: 'Ramón Castro',
    text: 'Una vez por partido, en tu Pizarra: hasta tu próximo turno, tus jugadores de Defensa tienen +1 DEF.',
    effect: 'hasta tu próximo turno, tus jugadores de Defensa tienen +1 DEF.',
    flavor: 'Un gol en contra es una ofensa personal.',
  },
};

export const nations: Record<string, string> = {
  ARG: 'Argentina',
  BRA: 'Brasil',
  URU: 'Uruguay',
  ESP: 'España',
  GER: 'Alemania',
  CHI: 'Chile',
  MEX: 'México',
  POR: 'Portugal',
};
