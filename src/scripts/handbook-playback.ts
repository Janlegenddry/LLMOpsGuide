/** Shared transport behavior; only the current figure reveals controls. */
export function installPlaybackControls(root: HTMLElement) {
  if (root.hasAttribute('data-playback')) return;
  root.setAttribute('data-playback', '');
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    document.querySelectorAll('[data-playback][data-touch-open]').forEach(el => { if (el !== root) el.removeAttribute('data-touch-open'); });
    root.setAttribute('data-touch-open', '');
  });
  document.addEventListener('pointerdown', e => {
    if (!root.contains(e.target as Node)) root.removeAttribute('data-touch-open');
  });
}
/** Clock for evidence/estimate displays. A manual edit or seek never schedules a stale continuation. */
export function playbackClock(root: HTMLElement, viewport: HTMLElement, paint: (fraction: number, playing: boolean) => void, duration = 5200, holdMs = 1300) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let position = reduced.matches ? 1 : 0, playing = !reduced.matches, visible = false, last = 0, held = 0, raf = 0;
  const draw = () => { root.dataset.playing = String(playing); root.dataset.progress = String(position); paint(position, playing); };
  function stopFrame() { if (raf) cancelAnimationFrame(raf); raf = last = 0; }
  function sync() { stopFrame(); if (playing && visible && !document.hidden) raf = requestAnimationFrame(tick); }
  function tick(now: number) {
    raf = 0; if (!playing || !visible || document.hidden) { last = 0; return; }
    if (last) {
      const delta = Math.min(150, now - last);
      if (position === 1) {
        held += delta;
        if (held >= holdMs) { if (reduced.matches) playing = false; else position = 0; held = 0; }
      } else position = Math.min(1, position + delta / duration);
    }
    last = now; draw(); if (playing) raf = requestAnimationFrame(tick);
  }
  function seek(value: number) { position = Math.max(0, Math.min(1, value)); held = 0; playing = false; draw(); sync(); }
  function replay() { position = held = 0; playing = true; draw(); sync(); }
  function toggle() { if (playing) playing = false; else { if (position === 1) position = held = 0; playing = true; } draw(); sync(); }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .12 });
  observer.observe(viewport); document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { if (reduced.matches && playing) seek(1); else draw(); });
  installPlaybackControls(root); draw();
  return { seek, replay, toggle, draw, get position() { return position; } };
}
