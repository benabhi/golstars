// Keyboard shortcuts: Esc closes a dialog; in a match, 1 to 6 highlight a card type in
// your hand, 0 or Esc clear it, and O sorts the hand.
import { HAND_TYPES, clearHandFilter, closeModal, sortHand, toggleHandFilter } from '../state/actions';
import { ui } from '../state/session.svelte';

export function installKeyboard(): void {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.modal) {
      closeModal();
      return;
    }
    const active = document.activeElement;
    if (!ui.g || ui.screen !== 'game' || ui.modal || e.ctrlKey || e.metaKey || e.altKey) return;
    if (active && /INPUT|TEXTAREA/.test(active.tagName)) return;
    const n = Number(e.key);
    if (n >= 1 && n <= HAND_TYPES.length) toggleHandFilter(HAND_TYPES[n - 1]);
    else if (e.key === '0' || e.key === 'Escape') clearHandFilter();
    else if (e.key === 'o' || e.key === 'O') sortHand();
  });
}
