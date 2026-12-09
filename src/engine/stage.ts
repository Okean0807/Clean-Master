/** Einsteiger-Stufen (Progressive Disclosure) – eigenständig, damit Engine-Module sie ohne Import-Zyklen nutzen können. */
import type { GuidanceId } from '../store/useSettingsStore';

export type Stage = 1 | 2 | 3;
/** Ab welchem Tag welche Stufe gilt. AUTO: Tag 1 = 1, Tag 2–3 = 2, ab Tag 4 = 3. */
export function stageOf(day: number, g: GuidanceId = 'AUTO'): Stage {
  if (g === 'VOLL') return 3;
  const [a, b] = g === 'EINSTEIGER' ? [3, 7] : [1, 3];
  return day < a ? 1 : day < b ? 2 : 3;
}
