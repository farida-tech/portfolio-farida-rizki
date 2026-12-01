/* Snap assist: every scroll settles on a full page, never half of one.
   - When two pages share the screen after a scroll, it glides to the one you were heading to.
   - Pages taller than the screen still scroll freely inside; it only snaps at their edges.
   - Only reacts to your own scrolling (wheel, touch, keys, scrollbar), never to menu/link jumps. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const THRESHOLD = 0.2;      // how much of the next page must show before it snaps forward
  let lastInput = 0, touching = false, lastY = scrollY, dir = 1, timer = 0;

  const pages = () => [...document.querySelectorAll('.snap')]
    .filter(el => !el.parentElement.closest('.snap') && el.offsetParent !== null);

  const markInput = () => { lastInput = performance.now(); };
  addEventListener('wheel', markInput, { passive: true });
  addEventListener('touchstart', () => { touching = true; markInput(); }, { passive: true });
  addEventListener('touchend', () => { touching = false; markInput(); if (!('onscrollend' in window)) schedule(); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; }, { passive: true });
  addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)) markInput();
  });
  addEventListener('pointerdown', e => { if (e.target === root) markInput(); }); // scrollbar drag

  function settle() {
    if (touching) return;
    if (performance.now() - lastInput > 1500) return;      // not a user scroll
    if (document.querySelector('dialog[open]')) return;     // lightbox open

    const y = scrollY, vh = innerHeight;
    const max = root.scrollHeight - vh;
    if (y <= 1 || y >= max - 1) return;

    const list = pages().map(el => {
      const top = el.getBoundingClientRect().top + y;
      return { top, bottom: top + el.offsetHeight };
    });
    let i = -1;
    list.forEach((p, n) => { if (p.top <= y + 1) i = n; });
    if (i < 0) return;

    const cur = list[i];
    const next = list[i + 1];
    const edge = next ? next.top : cur.bottom;               // where the next page starts
    if (edge >= y + vh - 1) return;                           // inside one page: free reading

    const backTarget = Math.max(cur.top, edge - vh);          // show the end of the current page
    const fwdTarget = Math.min(next ? next.top : max, max);   // start of the next page
    const nextShown = (y + vh - edge) / vh;                   // share of screen taken by next page

    const target = dir > 0
      ? (nextShown > THRESHOLD ? fwdTarget : backTarget)
      : (nextShown < 1 - THRESHOLD ? backTarget : fwdTarget);

    if (Math.abs(target - y) < 2) return;
    scrollTo({ top: target, behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(settle, 'onscrollend' in window ? 400 : 140);
  }

  addEventListener('scroll', () => {
    const y = scrollY;
    if (y !== lastY) dir = y > lastY ? 1 : -1;
    lastY = y;
    if (!('onscrollend' in window)) schedule();
  }, { passive: true });

  if ('onscrollend' in window) addEventListener('scrollend', () => { clearTimeout(timer); settle(); });
})();
