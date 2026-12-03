// Spanish: the "How to play" screen (from the "?" button and the menu).
// Texts may hold simple HTML (<b>) and {momentum}, which shows the Momentum pentagon.
// Each item names an icon drawn by the component (see components/help/HelpIcon.svelte).

export const help = {
  title: 'Cómo se juega',
  subtitle: 'Reglas rápidas',
  sections: {
    match: {
      title: 'El partido',
      intro:
        'Armás tu equipo con las cartas de tu mano y jugás contra el rival ronda por ronda. Gana el que hace más goles.',
      items: [
        {
          icon: 'clock',
          title: '2 tiempos de 10 rondas',
          text: 'Cada tiempo son 45 minutos (90 en total). En cada ronda juega primero un equipo y después el otro.',
        },
        {
          icon: 'coach',
          title: 'Tu DT',
          text: 'Empieza en la mesa. Define los dos estilos de tu mazo y tiene una habilidad de una vez por partido.',
        },
        {
          icon: 'swap',
          title: 'Mano inicial',
          text: 'Robás 7. Podés cambiarla por una carta menos (7 → 6 → 5…) y mirar la primera del mazo.',
        },
        {
          icon: 'whistle',
          title: 'Entretiempo',
          text: 'Hasta 2 cambios (vuelven a tu mano) y cada equipo roba 1 carta.',
        },
        {
          icon: 'trophy',
          title: 'Modos',
          text: '<b>Amistoso</b>: el empate vale. <b>Eliminatoria</b>: penales. <b>Copa</b>: alargue de 2 tiempos de 5 rondas con gol de oro (1 cambio y 1 carta), y después penales.',
        },
        {
          icon: 'ball',
          title: 'Después de un gol',
          text: 'Saca del medio el equipo que lo recibió y gana {momentum} extra.',
        },
      ],
    },
    turn: {
      title: 'Tu turno',
      intro: 'Cada turno tiene cinco fases. Las importantes son la Pizarra y el Juego.',
      steps: [
        {
          icon: 'refresh',
          title: 'Inicio',
          text: 'Tus jugadores se enderezan. Tu Momentum {momentum} se llena hasta el número de ronda del tiempo: 1 en la primera, 10 en la última. Vuelve a 1 al empezar el segundo tiempo; en el alargue va de 6 a 10.',
        },
        { icon: 'draw', title: 'Robo', text: 'Robás 1 carta (el que saca no roba en su primer turno).' },
        {
          icon: 'board',
          title: 'Pizarra',
          text: 'Poné jugadores, tácticas, condiciones y equipamiento arrastrándolos a la cancha. Mover un jugador cuesta 1.',
        },
        {
          icon: 'play',
          title: 'Juego',
          text: 'Con la pelota: Pase, Regate, Tiro, Centro o Pelotazo. Sin la pelota: 1 Presión.',
        },
        { icon: 'hand', title: 'Final', text: 'Máximo 8 cartas en la mano: las que sobran van al Banco.' },
      ],
      tip: 'Guardá Momentum para responder con <b>Jugadas rápidas</b> en el turno del rival.',
    },
    cards: {
      title: 'Las cartas',
      intro: 'Cada carta cuesta Momentum {momentum}. Tocá una carta para verla en grande.',
      types: {
        player:
          'Juega en una línea: Arco, Defensa, Medio o Ataque. En su posición natural rinde al máximo; fuera de ella, −1 en todo.',
        technique: 'Se elige al hacer una acción y le suma a ese duelo.',
        quick: 'Se juega en cualquier momento, también en el turno rival, para darle vuelta a un duelo.',
        tactic: 'Queda en juego y afecta a todo tu equipo. Máximo 3 a la vez.',
        condition: 'Estadio, Clima o Terreno: afectan a los dos equipos. Una de cada tipo.',
        equipment: 'Se le pone a un jugador tuyo (uno por jugador) y lo mejora.',
      },
    },
    table: {
      title: 'La mesa',
      intro:
        'Cada equipo tiene su lado de la cancha con tres líneas y el arco. La pelota avanza por tres zonas hasta el área rival.',
      lines: ['Arco', 'Defensa', 'Medio', 'Ataque'],
      items: [
        { icon: 'deck', title: 'Mazo', text: 'Tus cartas boca abajo. Robás de arriba.' },
        {
          icon: 'bench',
          title: 'Banco',
          text: 'Tu descarte: cartas usadas, tácticas reemplazadas, condiciones anteriores, equipamiento suelto y lesionados.',
        },
        { icon: 'locker', title: 'Vestuario', text: 'Jugadores expulsados por doble amarilla.' },
        {
          icon: 'cloud',
          title: 'Condiciones',
          text: 'Tres lugares compartidos: Estadio, Clima y Terreno. Si se juega otra del mismo tipo, la anterior va al Banco de su dueño. El Terreno se pone sobre una zona.',
        },
        {
          icon: 'boot',
          title: 'Equipamiento',
          text: 'Si el jugador sale de la cancha, el equipamiento va a tu Banco.',
        },
        {
          icon: 'cross',
          title: 'Lesión',
          text: 'Un lesionado va a tu Banco. La Jugada rápida Recuperación lo devuelve a tu mano.',
        },
      ],
    },
    actions: {
      title: 'Acciones y duelos',
      intro:
        'Cada acción es un duelo: el stat de tu jugador contra el del rival, más técnicas y jugadas rápidas. <b>Empate = gana el defensor.</b>',
      items: [
        { icon: 'pass', title: 'Pase', duel: 'PAS vs DEF', text: 'La pelota avanza una zona.' },
        {
          icon: 'dribble',
          title: 'Regate',
          duel: 'REG vs DEF',
          text: 'Avanza y el mismo jugador sigue con la pelota.',
        },
        {
          icon: 'shot',
          title: 'Tiro',
          duel: 'TIR vs ATJ',
          text: 'Desde tu Ataque es de media distancia: el arquero suma +2.',
        },
        { icon: 'cross', title: 'Centro', duel: 'AÉR vs AÉR', text: 'Y después cabezazo: AÉR contra ATJ.' },
        {
          icon: 'longBall',
          title: 'Pelotazo',
          duel: 'PAS vs AÉR',
          text: 'Desde tu Defensa, la pelota cae en tu Ataque.',
        },
        { icon: 'press', title: 'Presión', duel: 'DEF vs REG', text: 'Sin la pelota: si ganás, la recuperás.' },
      ],
      footer: 'Una línea sin jugadores defiende con valor 1. Si perdés la pelota, tu fase de Juego termina.',
    },
    markers: {
      title: 'Marcadores',
      intro: 'Las marcas sobre los jugadores en la cancha. Pasá el mouse por encima para ver el detalle.',
      rows: [
        {
          chip: 'warm',
          label: 'Calor',
          text: 'Entrando en calor: lo bajaste este turno. Puede defender, pero no hace acciones ni Presión hasta tu próximo turno (Veloz lo ignora).',
        },
        {
          chip: 'exhausted',
          label: 'Agot.',
          text: 'Agotado: ya actuó este turno (la carta queda girada). Puede defender.',
        },
        {
          chip: 'yellow',
          label: '',
          text: 'Amarilla. Con la segunda se va expulsado al Vestuario y no podés bajar jugadores hasta tu próximo turno.',
        },
        { chip: 'out-of-position', label: '−1', text: 'Fuera de posición: −1 en todos sus stats.' },
        { chip: 'equipment', label: 'Botines', text: 'Lleva equipamiento. Pasá el mouse para ver qué hace.' },
        { chip: 'terrain', label: 'Barro', text: 'Está parado sobre el Terreno en juego y le afecta.' },
        {
          chip: 'stats',
          label: '',
          text: 'Stat en verde o rojo: está modificado. Pasá el mouse por el jugador para ver qué carta lo cambia (se ilumina).',
        },
      ],
    },
    shortcuts: {
      title: 'Atajos',
      intro: 'Con teclado, durante el partido.',
      rows: [
        [
          '1 – 6',
          'Resaltan un tipo de carta en tu mano: Jugadores, Técnicas, Rápidas, Tácticas, Condiciones y Equipamiento.',
        ],
        ['0 · Esc', 'Muestran todas las cartas de tu mano. Esc también cierra las ventanas.'],
        ['O', 'Ordena tu mano por tipo y costo. También podés arrastrar una carta a otro lugar de la mano.'],
      ],
    },
  },
};
