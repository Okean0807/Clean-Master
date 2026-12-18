import { useGameStore } from '../store/useGameStore';
import { evaluateRooms } from '../engine/roomModel';
import { visitHours } from '../engine/simulation';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { tr } from '../i18n';
import { CLOTH_REBUY, CLOTH_WASH_H, PROTOCOLS, PROTOCOL_IDS, SENS_LABEL, protocolOf, sensitivity, type ProtocolId } from '../engine/protocol';
import { CLOTH_ICON } from '../engine/loadout';
import type { ClothColor } from '../types/game';
import { Badge, Btn } from './ui';

/** Reinigungsprotokoll je Vertrag (Strikt / Standard / Ökonomisch) mit Live-Vergleich – und Tuch-Entscheidung bei fehlenden Tüchern. */
export default function ProtocolPanel({ contractId, missing = [], showProtocol = true }: { contractId: string; missing?: ClothColor[]; showProtocol?: boolean }) {
  const s = useGameStore();
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return null;
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
  const machine = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined;
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const sens = sensitivity(c.offer); const cur = protocolOf(c.offer);
  const rows = PROTOCOL_IDS.map((id) => {
    const o = { ...c.offer, protocol: id === 'STANDARD' ? undefined : id };
    const rooms = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp });
    const cross = Math.round((1 - rooms.reduce((a, r) => a * (1 - r.crossChance), 1)) * 100);
    const h = emp ? visitHours(s, o, emp, machine, brand) : null;
    return { id, cross, h };
  });
  const colors = new Set(evaluateRooms({ offer: c.offer, phGroup: c.selectedPh, brand, emp }).map((r) => r.color));
  const transition = cur === 'SCHNELL' && colors.has('ROT') && (colors.has('GRUEN') || colors.has('BLAU'));
  const plan = c.clothPlan;
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-slate-900/60 p-2 text-xs">
      {showProtocol && (<>
        <div className="flex flex-wrap items-center gap-1"><b className="text-slate-200">🧼 {tr(`Reinigungsprotokoll`)}</b><Badge tone={sens >= 1 ? 'red' : sens >= 0.5 ? 'amber' : 'slate'}>{tr(SENS_LABEL(sens))}</Badge>{(c.hygieneMiss ?? 0) > 0 && <Badge tone="red" title="Beim nächsten Gesundheitsamt-Besuch Bußgeld möglich">⚠ {c.hygieneMiss} Hygiene-Vorfall/-fälle</Badge>}</div>
        <div className="grid gap-1.5 sm:grid-cols-3" role="radiogroup" aria-label={tr(`Reinigungsprotokoll`)}>
          {rows.map((r) => { const d = PROTOCOLS[r.id]; return (
            <button key={r.id} type="button" role="radio" aria-checked={cur === r.id} onClick={() => s.setProtocol(c.id, r.id as ProtocolId)} className={`rounded-lg p-2 text-left ring-1 ${cur === r.id ? 'bg-accent-600/20 ring-accent-500' : 'bg-slate-800 ring-slate-700 hover:bg-slate-700'}`}>
              <div className="font-semibold text-slate-100">{d.icon} {tr(d.label)}</div>
              <div className="text-[0.6875rem] text-slate-400">{tr(d.short)}</div>
              <div className="mt-1 flex flex-wrap gap-1"><Badge plain tone={r.cross === 0 ? 'green' : r.cross >= 15 ? 'red' : 'slate'}>☣ {r.cross} %</Badge>{r.h !== null && <Badge plain>⏱ {r.h.toFixed(1)} h</Badge>}<Badge plain>🧺 ×{d.clothQty}</Badge>{d.extraCost > 0 && <Badge plain>+{d.extraCost.toString().replace('.', ',')} €</Badge>}</div>
            </button>); })}
        </div>
        <div className="text-slate-400">{tr(PROTOCOLS[cur].desc)}{emp && (emp.traits.includes('SCHLAMPIG') && cur !== 'STRIKT' ? ' ⚠ Die Person arbeitet erfahrungsgemäß unsauber.' : '')}{emp?.certificates.includes('RKI') ? ' ✓ Hygiene-Zertifikat senkt das Risiko.' : ''}</div>
        {transition && <div className="text-amber-300">⚠ Zonenübergang WC → Küche/Büro ohne Tuchwechsel: erhöhtes Kreuzkontaminations- und Beschwerderisiko.</div>}
      </>)}
      {missing.length > 0 && (
        <div className="rounded-lg border border-amber-700 bg-amber-950/40 p-2">
          <div className="font-semibold text-amber-200">🧺 Tücher fehlen: {missing.map((m) => CLOTH_ICON[m]).join(' ')} – wie weiter?</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Btn size="sm" tone={plan === 'NACHKAUFEN' ? 'primary' : 'ghost'} onClick={() => s.setClothPlan(c.id, plan === 'NACHKAUFEN' ? null : 'NACHKAUFEN')}>Reservetücher kaufen · {missing.length * CLOTH_REBUY} €</Btn>
            <Btn size="sm" tone={plan === 'WASCHEN' ? 'primary' : 'ghost'} onClick={() => s.setClothPlan(c.id, plan === 'WASCHEN' ? null : 'WASCHEN')}>Auswaschen · +{Math.round(CLOTH_WASH_H * 60 * missing.length)} min</Btn>
            <span className="self-center text-amber-300">{plan ? '✓ Entscheidung gespeichert' : 'Ohne Entscheidung: Risiko 35 % je Zone, Qualität −5.'}</span>
          </div>
        </div>
      )}
    </div>
  );
}
