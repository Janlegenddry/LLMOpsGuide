/** Intent is separate from the timer: an offscreen player is not a user-paused player. */
export function visibleLabClock(targets: Iterable<Element>, advance: () => void, intervalMs: number, onReduced: () => void, onPageHide: () => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, timer: ReturnType<typeof setInterval> | null = null;
  const visible = new Set<Element>();
  function sync() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    if (playing && visible.size && !document.hidden) timer = setInterval(() => {
      // Visibility can change before the observer callback runs.
      if (playing && visible.size && !document.hidden) advance();
    }, intervalMs);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, {threshold: 0.05});
  for (const target of targets) observer.observe(target);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => { if (motion.matches && playing) onReduced(); });
  window.addEventListener('pagehide', onPageHide);
  return {
    get playing() { return playing; },
    get reduced() { return motion.matches; },
    play() { if (!playing) { playing = true; sync(); } },
    pause() { playing = false; sync(); },
  };
}
