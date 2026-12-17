/**
 * v1.49: EINE Quelle für „reicht die Chemie?“ – identisch zur Regel in `visitInputs`/`runVisit`
 * (gewählte Marke + pH-Gruppe, Bedarf = Grundbedarf × Fach-Ersparnis × Saison). Kalender-Tageskarte, Einsatz-Planer,
 * Start-Wächter/Bereitschaft (`readiness`) und „Was jetzt?“ lesen alle hier, damit es keine widersprüchlichen Warnungen gibt.
 */
import type { ActiveContract, Employee } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { chemLitersNeeded } from './simulation';
import { skillFx } from './skills';
import { seasonFx } from './season';

export type ChemLevel = 'OK' | 'KNAPP' | 'LEER';
export interface ChemCheck { brandId: string; brandName: string; ph: string; stock: number; need: number; level: ChemLevel; /** anderer pH/Marke im Lager vorhanden (Hinweis, kein Ersatz) */ altStock: number }

export function chemCheck(s: GameData, c: ActiveContract, emp?: Employee): ChemCheck {
  const o = c.offer; const who = emp ?? s.employees.find((e) => e.id === c.assignedEmployeeId);
  const need = chemLitersNeeded(s, o, c.selectedBrand) * (who ? skillFx(s, who, o).chem : 1) * seasonFx(s, o.serviceType).chem;
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 0;
  const altStock = s.chemicals.filter((x) => !(x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)).reduce((a, x) => a + x.litersRemaining, 0);
  const level: ChemLevel = need <= 0 || stock >= need * 2 ? 'OK' : stock >= need ? 'KNAPP' : 'LEER';
  return { brandId: c.selectedBrand, brandName: CHEMICAL_BY_ID[c.selectedBrand]?.name ?? c.selectedBrand, ph: c.selectedPh, stock, need, level, altStock };
}
