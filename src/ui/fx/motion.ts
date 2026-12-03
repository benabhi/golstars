// Shared animation helpers.
export const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const prefersReducedMotion = (): boolean => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const fxLayer = (): HTMLElement => document.getElementById('fx') as HTMLElement;

/** Quick "pop in" for things that appear out of nowhere. */
export function pop(el: Element): void {
  if (prefersReducedMotion()) return;
  el.animate(
    [
      { opacity: 0, scale: '.7' },
      { opacity: 1, scale: '1' },
    ],
    {
      duration: 300,
      easing: 'cubic-bezier(.3,1.4,.5,1)',
    },
  );
}
