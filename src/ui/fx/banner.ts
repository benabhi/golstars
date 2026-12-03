// Turn banner: a slanted panel that sweeps in, text that slides behind it and a gold line.
// Banners queue up and lock the table while they run.
import { sfx } from '../audio/audio';
import { busyFor } from '../state/interaction.svelte';
import { fxLayer, prefersReducedMotion } from './motion';

const DURATION = 1450;
let chain: Promise<void> = Promise.resolve();

export function showTurnBanner(text: string, sub: string, color: string): void {
  if (prefersReducedMotion()) return;
  chain = chain.then(() => runBanner(text, sub, color));
}

/** Resolves when every queued banner has finished. */
export function bannersDone(): Promise<void> {
  return chain;
}

export function runBanner(text: string, sub: string, color: string): Promise<void> {
  const b = document.createElement('div');
  b.className = 'turn-banner';
  b.style.setProperty('--bcol', color);
  b.innerHTML =
    '<i class="banner-bg"></i><i class="banner-line"></i><div class="banner-text"><b></b><small></small></div>';
  (b.querySelector('b') as HTMLElement).textContent = text;
  (b.querySelector('small') as HTMLElement).textContent = sub;
  fxLayer().appendChild(b);
  sfx.banner();
  const bg = b.querySelector('.banner-bg') as HTMLElement;
  const line = b.querySelector('.banner-line') as HTMLElement;
  const txt = b.querySelector('.banner-text') as HTMLElement;
  const T = DURATION;
  busyFor(T + 60);
  // every animation holds its last (hidden) frame until the banner is removed: without
  // it, the banner showed in full for a frame between the end of the animation and its
  // removal, which looked like a flicker right before the next banner
  const opts = { duration: T, fill: 'forwards' as const };
  const sweep = bg.animate(
    [
      { clipPath: 'polygon(0 0,0 0,-8% 100%,-8% 100%)' },
      { clipPath: 'polygon(0 0,108% 0,100% 100%,-8% 100%)', offset: 0.2 },
      { clipPath: 'polygon(0 0,108% 0,100% 100%,-8% 100%)', offset: 0.78 },
      { clipPath: 'polygon(108% 0,108% 0,100% 100%,100% 100%)' },
    ],
    { ...opts, easing: 'cubic-bezier(.7,0,.2,1)' },
  );
  line.animate(
    [
      { transform: 'scaleX(0)', transformOrigin: 'left' },
      { transform: 'scaleX(1)', offset: 0.28 },
      { transform: 'scaleX(1)', opacity: 1, offset: 0.8 },
      { transform: 'scaleX(1)', opacity: 0 },
    ],
    { ...opts, easing: 'ease-out' },
  );
  txt.animate(
    [
      { transform: 'translateX(-60px) scaleX(1.25)', opacity: 0 },
      { transform: 'translateX(-60px) scaleX(1.25)', opacity: 0, offset: 0.12 },
      { transform: 'translateX(0)', opacity: 1, offset: 0.32 },
      { transform: 'translateX(14px)', opacity: 1, offset: 0.78 },
      { transform: 'translateX(70px)', opacity: 0 },
    ],
    { ...opts, easing: 'cubic-bezier(.2,.8,.2,1)' },
  );
  const done = () => b.remove();
  return sweep.finished.then(done, done);
}
