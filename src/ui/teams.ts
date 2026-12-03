// Team colors (A = you, blue; B = rival, red). Crest initials are localized (ui.crest).
import type { Side } from '../game/types';

export const TEAM: Record<Side, { color: string; gradient: string }> = {
  A: { color: '#3a86ff', gradient: 'linear-gradient(160deg,#4f8dff,#173a8a)' },
  B: { color: '#e63946', gradient: 'linear-gradient(160deg,#ff5a66,#7e0f1e)' },
};
