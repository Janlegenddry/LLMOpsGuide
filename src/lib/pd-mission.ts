/** Teaching fixture only: independent control/ordered KV arrivals, one shared clock. */
export function pdMission(k: number, c: number, t: number) {
  const end = 4 * k, ready = Math.max(end, c), start = Math.min(end, c);
  const groups = Math.min(4, Math.floor(t / k)), control = t >= c;
  const ok = t >= ready, wait = Math.max(0, Math.min(t, ready) - start);
  return {end, ready, start, groups, control, ok, wait};
}
