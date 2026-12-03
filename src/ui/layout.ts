// Screen fitting and responsive layouts.
// -----------------------------------------------------------------------------
// The match screen was designed for a 1366x768 desktop. Three layouts:
//   desktop   (>= 1100 x 560): the original design, zoomed up to 1.8x on big screens.
//   landscape (tablets and phones held sideways): the same design scaled down to fit.
//   portrait  (phones and tablets held upright): a stacked layout (see styles/portrait.css).
// The zoom factor is applied with CSS `zoom` on #app and #peek; --vh/--vw are set in
// logical pixels so clamp() sizes keep working at any zoom.
// -----------------------------------------------------------------------------
export type LayoutMode = 'desktop' | 'landscape' | 'portrait';

export const layout = {
  mode: 'desktop' as LayoutMode,
  zoom: 1,
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function computeLayout(w: number, h: number): { mode: LayoutMode; zoom: number } {
  if (w >= 1100 && h >= 560) return { mode: 'desktop', zoom: clamp(Math.min(w / 1366, h / 768), 1, 1.8) };
  if (h > w) return { mode: 'portrait', zoom: clamp(Math.min(w / 430, h / 860), 0.75, 1.8) };
  return { mode: 'landscape', zoom: Math.min(1, w / 1180, h / 660) };
}

/** Logical viewport size (CSS pixels divided by the zoom). */
export const logicalWidth = (): number => window.innerWidth / layout.zoom;
export const logicalHeight = (): number => window.innerHeight / layout.zoom;

export function fitScreen(): void {
  const { mode, zoom } = computeLayout(window.innerWidth, window.innerHeight);
  layout.mode = mode;
  layout.zoom = zoom;
  for (const id of ['app', 'peek']) {
    const el = document.getElementById(id);
    if (el) el.style.zoom = String(zoom);
  }
  const root = document.documentElement;
  root.dataset.layout = mode;
  root.style.setProperty('--vh', window.innerHeight / zoom / 100 + 'px');
  root.style.setProperty('--vw', window.innerWidth / zoom / 100 + 'px');
}
