// Hover preview state (#peek): the card under the mouse, with live stats for players on the pitch.
import type { LiveStats } from '../components/cards/Card.svelte';

export interface PeekLine {
  label: string;
  base: number;
  v: number;
  cls: string;
  mods: string;
}

export const peek = $state({
  on: false,
  cardId: '',
  live: null as LiveStats | null,
  lines: [] as PeekLine[],
  statuses: [] as { kind: string; tip: string }[],
  left: '16px',
  right: 'auto',
});
