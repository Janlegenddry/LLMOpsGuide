/** Automatic heavy-scene loading only. Explicit manual interactions are separate.
 * Use current pre- and post-await state, not a captured preference. */
export type MotionAdmission = { reduced: boolean; visible: boolean; pageActive: boolean; documentHidden: boolean };
export function canAutoLoadScene(s: MotionAdmission): boolean {
  return !s.reduced && s.visible && s.pageActive && !s.documentHidden;
}
