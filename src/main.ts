// Entry point: styles, locale, screen fitting, the Svelte app and the global input handlers.
import './styles/tokens.css';
import './styles/base.css';
import './styles/controls.css';
import './styles/card.css';
import './styles/menu.css';
import './styles/match.css';
import './styles/panel.css';
import './styles/hand.css';
import './styles/dialogs.css';
import './styles/help.css';
import './styles/effects.css';
import './styles/portrait.css';

import { mount } from 'svelte';
import App from './App.svelte';
import Peek from './ui/components/Peek.svelte';
import { getLocale, setLocale, t } from './i18n';
import { installSound } from './ui/audio/audio';
import { installDrag } from './ui/interaction/drag';
import { installHover } from './ui/interaction/hover';
import { installKeyboard } from './ui/interaction/keyboard';
import { fitScreen } from './ui/layout';
import { schedule, ui } from './ui/state/session.svelte';

setLocale('es');
document.documentElement.lang = getLocale();
document.title = t('ui.appName');

fitScreen();
mount(App, { target: document.getElementById('app') as HTMLElement });
mount(Peek, { target: document.getElementById('peek') as HTMLElement });
installHover();
installDrag();
installKeyboard();
installSound();

window.addEventListener('resize', () => {
  fitScreen();
  schedule();
});
schedule();

// Handy for debugging from the browser console and for automated tests.
declare global {
  interface Window {
    __golstars?: { ui: typeof ui };
  }
}
window.__golstars = { ui };
