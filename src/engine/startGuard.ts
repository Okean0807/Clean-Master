/** v1.10: Vor-Schicht-Wächter – warnt vor riskanten Starts (reine Funktion, mutiert nichts). */
import type { GameData } from '../types/state';
import { readiness } from './guide';
import { runway } from './insights';

export type FixId = 'PACK' | 'SERVICE' | 'GO_PLAN' | 'GO_STAFF' | 'GO_BOOKS';
export interface StartRisk { id: string; icon: string; text: string; fix?: { id: FixId; label: string; arg?: string } }

export function startRisks(s: GameData): StartRisk[] {
  const rd = readiness(s); const out: StartRisk[] = [];
  if (!rd.stops) return out; // keine Einsätze → kein Risiko
  for (const i of rd.issues.filter((x) => x.sev === 'KRITISCH')) {
    const key = /Schlüssel|PSA|Gerät|Tücher/.test(i.text);
    const noEmp = /kein Mitarbeiter|erschöpft/.test(i.text);
    out.push({ id: `R:${i.text}`, icon: key ? '🔑' : noEmp ? '😵' : '🧴', text: i.text, fix: key ? { id: 'PACK', label: 'Alles einpacken' } : noEmp ? { id: 'GO_STAFF', label: 'Team prüfen' } : { id: 'GO_PLAN', label: 'Packliste öffnen' } });
  }
  const bad = s.fleet.find((v) => v.condition < 25);
  if (bad) out.push({ id: `V:${bad.id}`, icon: '🚐', text: `${bad.modelName} ist stark verschlissen (${Math.round(bad.condition)} %) – Panne wahrscheinlich, die Schicht könnte ausfallen.`, fix: { id: 'SERVICE', label: 'Werkstatt (150 €)', arg: bad.id } });
  const rw = runway(s);
  if (s.cash < 0) out.push({ id: 'C:neg', icon: '💸', text: `Kasse im Minus (${Math.round(s.cash)} €) – bald werden Löhne nicht mehr gedeckt.`, fix: { id: 'GO_BOOKS', label: 'Zur Buchhaltung' } });
  else if (rw.level === 'KRITISCH' && rw.days < 10) out.push({ id: 'C:low', icon: '💸', text: `Geld reicht nur noch ca. ${rw.days} Tage – Kassenloch droht.`, fix: { id: 'GO_BOOKS', label: 'Zur Buchhaltung' } });
  return out;
}
