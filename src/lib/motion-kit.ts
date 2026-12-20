/**
 * The shared motion kit's loader (docs/MOTION.md), run on every page from Base.astro. It fetches nothing on a page
 * that uses no part of the kit:
 *   [data-scene]  the parallax runtime (src/components/home3d/parallax-runtime.ts), loaded as the homepage loads it:
 *                 at an idle moment, only while motion is allowed (else once it is). initParallax() is a no-op the
 *                 second time, so a page that also loads it itself (index.astro) is fine.
 *   [data-fx]     the text effects (src/lib/text-fx.ts).
 */
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const allowed = () => !reduce.matches && html.dataset.motion !== 'paused';

function loadParallax() {
  const go = () =>
    import('@/components/home3d/parallax-runtime')
      .then((m) => m.initParallax())
      .catch(() => { delete html.dataset.px; });
  const later = () => {
    if (!allowed()) return;
    reduce.removeEventListener('change', later);
    removeEventListener('fp:motion', later);
    go();
  };
  if (allowed()) {
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 });
    else setTimeout(go, 300);
  } else {
    reduce.addEventListener('change', later);
    addEventListener('fp:motion', later);
  }
}

export function initMotionKit(): void {
  if (document.querySelector('[data-scene]')) loadParallax();
  if (document.querySelector('[data-fx]')) import('@/lib/text-fx').then((m) => m.initTextFx()).catch(() => {});
}
