// Spanish: quick rules reference shown from the "?" button and the menu.
// Rows whose key is a status chip carry the chip kind; the component draws it.

export const help = {
  title: 'Reglas rápidas',
  turn: {
    head: ['Turno', ''],
    rows: [
      ['Inicio', 'Tus jugadores se enderezan. Tu Momentum se llena hasta el número de ronda (máx. 10).'],
      ['Robo', 'Robás 1 carta (el que saca no roba en su primer turno).'],
      ['Pizarra', 'Poner jugadores, tácticas, condiciones y equipamiento. Mover un jugador cuesta 1.'],
      ['Juego', 'Con la pelota: Pase, Regate, Tiro, Centro o Pelotazo. Sin la pelota: 1 Presión.'],
      ['Final', 'Máximo 8 cartas en la mano.'],
    ],
  },
  shortcuts: {
    head: ['Atajos', ''],
    rows: [
      [
        '1 a 6',
        'Resaltan un tipo de carta en tu mano: Jugadores, Técnicas, Rápidas, Tácticas, Condiciones y Equipamiento. 0 o Esc muestran todas.',
      ],
      ['O', 'Ordena tu mano por tipo y costo. También podés arrastrar una carta a otro lugar de la mano.'],
    ],
  },
  zones: {
    head: ['Zona', 'Qué hay'],
    rows: [
      ['Mazo', 'Tus cartas boca abajo. Robás de arriba.'],
      [
        'Banco',
        'Tu descarte: Técnicas y Jugadas rápidas usadas, tácticas reemplazadas (máximo 3 en juego), condiciones anteriores, equipamiento suelto y lesionados.',
      ],
      ['Vestuario', 'Jugadores expulsados por doble amarilla.'],
      [
        'Condiciones',
        'Tres lugares compartidos arriba a la derecha: Estadio, Clima y Terreno. Una de cada una; si se juega otra del mismo tipo, la anterior va al Banco de su dueño. El Terreno se pone sobre una zona de la cancha.',
      ],
      [
        'Equipamiento',
        'Se le pone a un jugador tuyo (uno por jugador). Si el jugador sale de la cancha, va a tu Banco.',
      ],
      ['Lesión', 'Un jugador lesionado va a tu Banco. La Jugada rápida Recuperación lo devuelve a tu mano.'],
    ],
  },
  actions: {
    head: ['Acción', 'Duelo'],
    rows: [
      ['Pase', 'PAS contra DEF: la pelota avanza una zona.'],
      ['Regate', 'REG contra DEF: avanza y el mismo jugador sigue con la pelota.'],
      ['Tiro', 'TIR contra ATJ. Desde tu Ataque es de media distancia: el arquero suma +2.'],
      ['Centro', 'AÉR contra AÉR y después cabezazo: AÉR contra ATJ.'],
      ['Pelotazo', 'Desde tu Defensa: PAS contra AÉR, la pelota cae en tu Ataque.'],
      ['Presión', 'DEF contra REG: si ganás, recuperás la pelota.'],
    ],
  },
  markers: {
    head: ['Marcador', 'Qué significa'],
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
  match: {
    head: ['Partido', ''],
    rows: [
      ['DT', 'Empieza en la mesa. Define los dos estilos de tu mazo y tiene una habilidad de una vez por partido.'],
      ['Mulligan', 'Al empezar podés cambiar tu mano por una carta menos (7 → 6 → 5…) y mirar la primera del mazo.'],
      ['Entretiempo', 'Hasta 2 cambios (vuelven a tu mano) y cada uno roba 1. En el alargue: 1 cambio y 1 carta.'],
    ],
  },
  footer:
    '<b>Empate = gana el defensor.</b> Una línea sin jugadores defiende con valor 1. Si perdés la pelota, tu fase de Juego termina. Después de un gol, saca del medio el que lo recibió y gana {momentum} extra.',
};
