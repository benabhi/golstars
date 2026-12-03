<!-- Classic panel ball (black pentagons). Its glow takes the color of the team that has it. -->
<script lang="ts" module>
  const pentagonPoints = (cx: number, cy: number, r: number, rot: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((rot + i * 72) * Math.PI) / 180;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');

  const BALL_SVG = (() => {
    let outer = '';
    let seams = '';
    const f = (n: number) => n.toFixed(2);
    for (let k = 0; k < 5; k++) {
      const a = ((-90 + k * 72) * Math.PI) / 180;
      const b = ((-90 + k * 72 + 36) * Math.PI) / 180;
      outer += `<polygon points="${pentagonPoints(13.6 * Math.cos(a), 13.6 * Math.sin(a), 5, -90 + k * 72 + 180)}"/>`;
      seams +=
        `<line x1="${f(5.6 * Math.cos(a))}" y1="${f(5.6 * Math.sin(a))}" x2="${f(9 * Math.cos(a))}" y2="${f(9 * Math.sin(a))}"/>` +
        `<line x1="${f(9 * Math.cos(a))}" y1="${f(9 * Math.sin(a))}" x2="${f(11.6 * Math.cos(b))}" y2="${f(11.6 * Math.sin(b))}"/>` +
        `<line x1="${f(11.6 * Math.cos(b))}" y1="${f(11.6 * Math.sin(b))}" x2="${f(16 * Math.cos(b))}" y2="${f(16 * Math.sin(b))}"/>`;
    }
    return `<svg viewBox="-15.5 -15.5 31 31" aria-hidden="true"><defs><radialGradient id="ball-shade" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#e9ecf3"/><stop offset="1" stop-color="#9aa1b5"/></radialGradient><clipPath id="ball-clip"><circle r="15"/></clipPath></defs><circle r="15" fill="url(#ball-shade)"/><g clip-path="url(#ball-clip)"><g stroke="#2a3044" stroke-width=".8" fill="none">${seams}</g><g fill="#1b2133"><polygon points="${pentagonPoints(0, 0, 5.6, -90)}"/>${outer}</g></g><circle r="14.6" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/><ellipse cx="-5" cy="-6.5" rx="4.5" ry="2.6" fill="rgba(255,255,255,.55)" transform="rotate(-30 -5 -6.5)"/></svg>`;
  })();
</script>

<script lang="ts">
  import type { Side } from '../../../game/types';
  import { TEAM } from '../../teams';

  let { owner }: { owner: Side } = $props();
</script>

<div class="ball" data-fid="ball" style="--bc:{TEAM[owner].color}">{@html BALL_SVG}</div>
