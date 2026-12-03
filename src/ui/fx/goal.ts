// Goal celebration: flash, shaking pitch, team-colored band, letters dropping one by one,
// pulsing score and confetti. Locks the table for 2.6 s.
import type { Side } from '../../game/types';
import { t } from '../../i18n';
import { busyFor } from '../state/interaction.svelte';
import { TEAM } from '../teams';
import { fxLayer, prefersReducedMotion } from './motion';

export function goalCelebration(subtitle: string, side: Side | null): void {
  if (prefersReducedMotion()) return;
  const color = TEAM[side || 'A'].color;
  busyFor(2600);
  const wrap = document.createElement('div');
  wrap.className = 'goal-fx';
  wrap.style.setProperty('--gc', color);
  wrap.innerHTML =
    '<i class="goal-flash"></i><i class="goal-band"></i><i class="goal-rays"></i><div class="goal-text"><div class="goal-word"></div><div class="goal-sub"></div></div>';
  const word = wrap.querySelector('.goal-word') as HTMLElement;
  [...t('ui.fx.goal')].forEach((ch, i) => {
    const span = document.createElement('span');
    span.style.setProperty('--i', String(i));
    span.textContent = ch;
    word.appendChild(span);
  });
  (wrap.querySelector('.goal-sub') as HTMLElement).textContent = subtitle;
  fxLayer().appendChild(wrap);
  (wrap.querySelector('.goal-flash') as HTMLElement).animate([{ opacity: 0.85 }, { opacity: 0 }], {
    duration: 500,
    easing: 'ease-out',
    fill: 'forwards',
  });
  (wrap.querySelector('.goal-band') as HTMLElement).animate(
    [
      { transform: 'translateY(-50%) skewY(-6deg) scaleY(0)' },
      { transform: 'translateY(-50%) skewY(-6deg) scaleY(1)', offset: 0.12 },
      { transform: 'translateY(-50%) skewY(-6deg) scaleY(1)', opacity: 1, offset: 0.82 },
      { transform: 'translateY(-50%) skewY(-6deg) scaleY(0)', opacity: 0 },
    ],
    { duration: 2800, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' },
  );
  (wrap.querySelector('.goal-rays') as HTMLElement).animate(
    [
      { opacity: 0, transform: 'translate(-50%,-50%) rotate(0deg) scale(.6)' },
      { opacity: 0.7, offset: 0.15 },
      { opacity: 0, transform: 'translate(-50%,-50%) rotate(40deg) scale(1.3)' },
    ],
    { duration: 2800, easing: 'ease-out', fill: 'forwards' },
  );
  word.querySelectorAll('span').forEach((sp, i) =>
    sp.animate(
      [
        { transform: 'translateY(-140%) scale(1.6)', opacity: 0 },
        { transform: 'translateY(8%) scale(.96)', opacity: 1, offset: 0.6 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ],
      { duration: 420, delay: 120 + i * 60, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' },
    ),
  );
  (wrap.querySelector('.goal-text') as HTMLElement).animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.15)' }],
    { duration: 2800, easing: 'ease-in', fill: 'forwards' },
  );
  (wrap.querySelector('.goal-sub') as HTMLElement).animate(
    [
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 400, delay: 650, easing: 'ease-out', fill: 'backwards' },
  );
  const board = document.querySelector('.game .board');
  if (board)
    board.animate(
      [
        { translate: '0 0' },
        { translate: '-7px 4px' },
        { translate: '6px -5px' },
        { translate: '-4px 3px' },
        { translate: '3px -2px' },
        { translate: '0 0' },
      ],
      { duration: 480, easing: 'ease-out' },
    );
  setTimeout(() => {
    const score = document.querySelectorAll('.scorebug .score')[side === 'B' ? 1 : 0];
    if (score)
      score.animate(
        [
          { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(245,184,46,0)' },
          { transform: 'scale(1.45)', boxShadow: '0 0 30px 10px rgba(245,184,46,.9)', offset: 0.3 },
          { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(245,184,46,0)' },
        ],
        { duration: 1100, delay: 400, easing: 'cubic-bezier(.3,1.4,.5,1)' },
      );
  }, 60);
  const colors = [color, '#ffffff', '#f5b82e'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.background = colors[i % 3];
    if (i % 4 === 0) p.style.borderRadius = '50%';
    wrap.appendChild(p);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
    const d = 220 + Math.random() * 420;
    p.animate(
      [
        { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
        {
          transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${Math.random() * 540}deg)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d + 420}px) rotate(${Math.random() * 900}deg)`,
          opacity: 0,
        },
      ],
      { duration: 2000 + Math.random() * 900, delay: 150, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'backwards' },
    );
  }
  setTimeout(() => wrap.remove(), 3200);
}
