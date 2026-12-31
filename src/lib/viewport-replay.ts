/** Silent mechanism replay. Preserve the user's intended state across scroll and visibility. */
export function viewportReplay({
  root, motion, button, advance, playLabel, interval = 700,
}: {
  root: HTMLElement; motion: HTMLElement; button: HTMLElement;
  advance: () => void; playLabel: string; interval?: number;
}) {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wanted = !preference.matches, manual = false, explicitHold = false, materialVisible = false, buttonVisible = false, pageActive = true;
  let timer: number | undefined;
  const sync = () => {
    const running = wanted && pageActive && !document.hidden && (materialVisible || (manual && buttonVisible));
    root.dataset.replayIntent = wanted ? 'play' : 'hold';
    root.dataset.replayRunning = String(running);
    button.textContent = wanted ? '暂停 ⏸' : playLabel;
    button.setAttribute('aria-pressed', String(wanted));
    if (running && timer === undefined) timer = window.setInterval(advance, interval);
    else if (!running && timer !== undefined) { window.clearInterval(timer); timer = undefined; }
  };
  const hold = () => { wanted = false; manual = false; explicitHold = true; sync(); };
  const click = () => { wanted = !wanted; manual = wanted; explicitHold = !wanted; sync(); };
  const preferenceChanged = () => { wanted = !preference.matches && !explicitHold; manual = false; sync(); };
  const hide = () => { pageActive = false; sync(); };
  const show = () => { pageActive = true; sync(); };
  const isVisible = (element: HTMLElement) => {
    const b = element.getBoundingClientRect();
    return b.bottom > 0 && b.top < window.innerHeight && b.right > 0 && b.left < window.innerWidth;
  };
  const measure = () => { materialVisible = isVisible(motion); buttonVisible = isVisible(button); sync(); };
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const ent of entries) {
      if (ent.target === motion) materialVisible = ent.isIntersecting && ent.intersectionRatio > 0;
      if (ent.target === button) buttonVisible = ent.isIntersecting && ent.intersectionRatio > 0;
    }
    sync();
  }, { threshold: [0, 0.01] }) : undefined;
  if (observer) { observer.observe(motion); observer.observe(button); }
  else { window.addEventListener('scroll', measure, { passive: true }); window.addEventListener('resize', measure); }
  button.addEventListener('click', click);
  root.addEventListener('change', hold);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  preference.addEventListener('change', preferenceChanged);
  measure();
  return { hold, dispose() {
    pageActive = false; sync(); observer?.disconnect();
    button.removeEventListener('click', click); root.removeEventListener('change', hold);
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', hide); window.removeEventListener('pageshow', show);
    preference.removeEventListener('change', preferenceChanged);
    window.removeEventListener('scroll', measure); window.removeEventListener('resize', measure);
  } };
}
