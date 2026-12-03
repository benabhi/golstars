# Golstars

> Juego de cartas coleccionables de fútbol: armá tu equipo con tu DT y jugá contra la computadora.
> **Jugar:** https://benabhi.github.io/golstars/

Golstars is a football (soccer) trading card game played against an AI opponent, in the browser.
It runs entirely on the client: there is no server, and it is published on GitHub Pages.

## Stack

- **[Svelte 5](https://svelte.dev)** (runes) + **TypeScript** (strict) + **[Vite](https://vite.dev)**
- **Vitest** for tests, **ESLint** + **Prettier** for code style
- GitHub Actions builds, tests and deploys to GitHub Pages on every push to `main`

## Getting started

Requires Node 20 or newer.

```bash
npm install
npm run dev        # development server with hot reload
npm run build      # production build in dist/
npm run preview    # serve the production build
npm test           # rules engine tests (120 AI vs AI matches, deck checks)
npm run check      # type checking (svelte-check)
npm run lint       # ESLint
npm run format     # Prettier
```

## Project layout

```
src/
  game/                 rules engine, framework-agnostic (no DOM)
    engine.ts           Game class: turns, duels, cards in play, match flow
    ai.ts               computer opponent (a Controller like the human one)
    types.ts            shared types (cards, units, duels, log...)
    cards/catalog.ts    card definitions: data + small rule scripts
    cards/decks.ts      coach decks and deck validation
  i18n/                 localization
    index.ts            t() / html() with typed keys, card text lookup
    locales/es/         Spanish texts (UI, rules vocabulary, cards, quick rules)
  ui/
    state/              UI state, actions, human controller, input lock
    view/               pure helpers that turn engine state into what is shown
    components/         Svelte components (cards, menu, match, dialogs, help)
    interaction/        drag and drop, hover preview and tooltips, keyboard
    fx/                 animations: FLIP card flights, reveals, turn banner, goal
    audio/              music and sound effects, synthesized with Web Audio (no files)
    layout.ts           screen fitting: desktop, landscape and portrait layouts
  styles/               global CSS split by area (tokens, cards, match, hand...)
  App.svelte, main.ts
public/images/          card art and icons
tests/                  Vitest tests
```

### How the UI redraws

The engine is a plain mutable object. Every engine event or player action calls
`schedule()`, which on the next animation frame records where each card is on screen,
publishes a new `view.frame` (the one reactive signal the components read), and then
animates every card from its old place to its new one (FLIP). That is how cards fly from
the hand to the pitch, from the deck to the hand, or from the rival's hand to the bench.

### Screen sizes

- **Desktop** (1100×560 and up): the original design, scaled up on big screens.
- **Landscape** tablets and phones: the same design, scaled down to fit.
- **Portrait** tablets and phones: a stacked layout (`src/styles/portrait.css`).

### Localization

All visible text lives in `src/i18n/locales/<code>/`. Spanish (`es`) is the reference
locale; to add a language, copy the `es` folder, translate the values (keep the keys and the
`{placeholders}`), and register it in `src/i18n/index.ts`.

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`, which type checks, tests, builds and
publishes `dist/` to GitHub Pages. In the repository settings, **Pages → Source** must be
set to **GitHub Actions**.
