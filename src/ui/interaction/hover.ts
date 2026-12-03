// Mouse hover helpers (only on devices that can hover):
//  - the help tooltip for every element with data-tip;
//  - the card preview (#peek) for every element with data-cid. Over a player on the pitch
//    it shows the current stats, what changes them and the player's states, and lights up
//    the cards in play that are changing them.
import { CARDS } from '../../game/cards/catalog';
import { logicalWidth } from '../layout';
import { peek, type PeekLine } from '../state/peek.svelte';
import { ui } from '../state/session.svelte';
import { statLabel, statRows } from '../text';
import { liveStats, statusList } from '../view/match';

const canHover = () => matchMedia('(hover:hover)').matches;
const appEl = () => document.getElementById('app') as HTMLElement;

let tooltip: HTMLElement;

function showTip(el: HTMLElement | null): void {
  if (!el) {
    tooltip.classList.remove('on');
    return;
  }
  tooltip.textContent = el.dataset.tip ?? '';
  const r = el.getBoundingClientRect();
  tooltip.classList.add('on');
  const w = tooltip.offsetWidth;
  const h = tooltip.offsetHeight;
  let x = r.left + r.width / 2 - w / 2;
  let y = r.top - h - 8;
  if (y < 6) y = r.bottom + 8;
  x = Math.max(6, Math.min(window.innerWidth - w - 6, x));
  tooltip.style.left = x + 'px';
  tooltip.style.top = y + 'px';
}

export function hideTooltip(): void {
  tooltip?.classList.remove('on');
}

function clearSources(): void {
  appEl()
    .querySelectorAll('.source-highlight')
    .forEach((x) => x.classList.remove('source-highlight'));
}

export function hidePeek(): void {
  peek.on = false;
  clearSources();
}

function showPeek(el: HTMLElement): void {
  const g = ui.g;
  const cid = el.dataset.cid as string;
  const u = g && el.classList.contains('unit') ? g.findUnit(Number(el.dataset.uid)) : null;
  const sources = new Set<string>();
  peek.cardId = cid;
  if (g && u) {
    const lines: PeekLine[] = [];
    for (const s of statRows(g.playerCard(u))) {
      const P = g.statParts(u, s);
      if (P.parts.length)
        lines.push({
          label: statLabel(s),
          base: P.base,
          v: P.v,
          cls: P.v > P.base ? 'up' : P.v < P.base ? 'down' : '',
          mods: P.parts.map((m) => `${m.v > 0 ? '+' : ''}${m.v} ${m.src}`).join(' · '),
        });
      for (const m of P.parts) if (m.cardId) sources.add(m.cardId);
    }
    peek.live = liveStats(g, u);
    peek.lines = lines;
    peek.statuses = statusList(g, u).map((x) => ({ kind: x.kind, tip: x.tip }));
  } else {
    peek.live = null;
    peek.lines = [];
    peek.statuses = [];
  }
  clearSources();
  if (sources.size)
    appEl()
      .querySelectorAll<HTMLElement>('[data-cid]')
      .forEach((x) => {
        if (x !== el && CARDS[x.dataset.cid as string] && sources.has(x.dataset.cid as string))
          x.classList.add('source-highlight');
      });
  const r = el.getBoundingClientRect();
  const onRight = r.left + r.width / 2 > window.innerWidth * 0.4;
  peek.left = onRight ? '16px' : 'auto';
  peek.right = onRight ? 'auto' : Math.min(400, Math.max(300, logicalWidth() * 0.24)) + 24 + 'px';
  peek.on = true;
}

const closest = (t: EventTarget | null, sel: string): HTMLElement | null =>
  t instanceof Element ? (t.closest(sel) as HTMLElement | null) : null;

export function installHover(): void {
  tooltip = document.createElement('div');
  tooltip.id = 'tooltip';
  document.body.appendChild(tooltip);

  document.addEventListener('mouseover', (e) => {
    if (!canHover() || ui.dragUid) return;
    showTip(closest(e.target, '[data-tip]'));
    const el = closest(e.target, '[data-cid]');
    if (!el || el.closest('.hand-card') || el.closest('.overlay')) {
      hidePeek();
      return;
    }
    showPeek(el);
  });
  document.addEventListener('mouseout', (e) => {
    if (closest(e.target, '[data-cid]') && !closest(e.relatedTarget, '[data-cid]')) hidePeek();
    if (closest(e.target, '[data-tip]') && !closest(e.relatedTarget, '[data-tip]')) showTip(null);
  });
}
