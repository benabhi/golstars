// When the rival plays a card, it is shown big in the middle of the screen and then
// flies to its place. Reveals queue up so two plays never overlap.
import { mount, unmount } from 'svelte';
import Card from '../components/cards/Card.svelte';
import { CARDS } from '../../game/cards/catalog';
import { t } from '../../i18n';
import { ui } from '../state/session.svelte';
import { beginBusy } from '../state/interaction.svelte';
import { fxLayer, pop } from './motion';

let chain: Promise<void> = Promise.resolve();

export function revealRivalCard(el: HTMLElement): void {
  const id = el.dataset.fid as string;
  const cid = el.dataset.cid;
  if (!cid) {
    pop(el);
    return;
  }
  ui.hidden.add(id);
  el.style.opacity = '0';
  const c = CARDS[cid];
  const toBench = el.closest('[data-pile]');
  const label = toBench
    ? ['quick', 'technique'].includes(c.type)
      ? t('ui.fx.rivalPlays')
      : t('ui.fx.toRivalBench')
    : t('ui.fx.rivalPlays');
  chain = chain.then(
    () =>
      new Promise<void>((done0) => {
        const release = beginBusy();
        const done = () => {
          release();
          done0();
        };
        const app = document.getElementById('app') as HTMLElement;
        const node = document.createElement('div');
        node.className = 'reveal';
        const inner = document.createElement('div');
        inner.className = 'reveal-inner';
        inner.innerHTML = `<div class="reveal-label"></div>`;
        (inner.firstElementChild as HTMLElement).textContent = label;
        node.appendChild(inner);
        const card = mount(Card, { target: inner, props: { cardId: cid } });
        fxLayer().appendChild(node);
        node.animate(
          [
            { opacity: 0, transform: 'scale(.5) rotate(-6deg)' },
            { opacity: 1, transform: 'scale(1) rotate(0)' },
          ],
          { duration: 280, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' },
        );
        setTimeout(() => {
          const target = app.querySelector(`[data-fid="${id}"]`);
          const finish = () => {
            unmount(card);
            node.remove();
            ui.hidden.delete(id);
            const t2 = app.querySelector<HTMLElement>(`[data-fid="${id}"]`);
            if (t2) {
              t2.style.opacity = '';
              pop(t2);
            }
            done();
          };
          if (!target) {
            finish();
            return;
          }
          const r = target.getBoundingClientRect();
          const n = inner.getBoundingClientRect();
          const dx = r.left + r.width / 2 - (n.left + n.width / 2);
          const dy = r.top + r.height / 2 - (n.top + n.height / 2);
          node
            .animate(
              [
                { transform: 'translate(0,0) scale(1)', opacity: 1 },
                { transform: `translate(${dx}px,${dy}px) scale(${r.width / n.width})`, opacity: 0.6 },
              ],
              { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' },
            )
            .finished.then(finish, finish);
        }, 1050);
      }),
  );
}
