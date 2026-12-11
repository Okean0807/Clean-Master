/** v1.10: Vor-Schicht-Wächter – warnt vor riskanten Starts (reine Funktion, mutiert nichts). */
import type { GameData } from '../types/state';
import { readiness } from './guide';
import { mustMissing } from './serviceReq';
import { runway } from './insights';
import { shiftGear } from './guide';
import { vehStatus , wornItems, conditionPct } from './vehGear';
import { siteFx, SITE_INFO } from './dynamics';
import { bestIn, gearShortages } from './gear';
import { needsPsa } from './loadout';
import { bondedNow, runsNow } from './crew';
import { activeChallenge } from './challenges';
import { SKILLS, skillLevel } from './skills';

export type FixId = 'PACK' | 'SERVICE' | 'GEAR_SERVICE' | 'GO_PLAN' | 'GO_STAFF' | 'GO_BOOKS' | 'GO_FLEET' | 'GO_EVENTS' | 'GO_JOBS' | 'GO_BUY_GEAR' | 'GO_BUY_CAR' | 'GO_BUY_TECH' | 'GO_BUY_CHEM';
export interface StartRisk { id: string; icon: string; text: string; fix?: { id: FixId; label: string; arg?: string } }

export function startRisks(s: GameData): StartRisk[] {
  const rd = readiness(s); const out: StartRisk[] = [];
  // v1.26: Fristen laufen ab (Eilauftrag, Kunde droht mit Kündigung) – unabhängig von Einsätzen
  for (const e of s.events) if (e.kind === 'LIFE' && e.expiresDay - s.day <= 1 && (e.lifeKind === 'URGENT' || e.lifeKind === 'GRUMBLE')) out.push({ id: `L:${e.id}`, icon: e.lifeKind === 'URGENT' ? '🔥' : '😠', text: e.lifeKind === 'URGENT' ? `${e.title} läuft bald ab – entscheiden, bevor der Auftrag an die Konkurrenz geht.` : `${e.clientName} droht mit Kündigung – die Frist läuft heute/morgen ab.`, fix: { id: 'GO_EVENTS', label: 'Entscheiden' } });
  if (!rd.stops) return out; // keine Einsätze → kein Risiko
  for (const i of rd.issues.filter((x) => x.sev === 'KRITISCH')) {
    const key = /Schlüssel|PSA|Gerät|Tücher/.test(i.text);
    const noEmp = /kein Mitarbeiter|erschöpft/.test(i.text);
    out.push({ id: `R:${i.text}`, icon: key ? '🔑' : noEmp ? '😵' : '🧴', text: i.text, fix: key ? { id: 'PACK', label: 'Alles einpacken' } : noEmp ? { id: 'GO_STAFF', label: 'Team prüfen' } : { id: 'GO_PLAN', label: 'Packliste öffnen' } });
  }
  const bad = s.fleet.find((v) => v.condition < 25);
  if (bad) out.push({ id: `V:${bad.id}`, icon: '🚐', text: `${bad.modelName} ist stark verschlissen (${Math.round(bad.condition)} %) – Panne wahrscheinlich, die Schicht könnte ausfallen.`, fix: { id: 'SERVICE', label: 'Werkstatt (150 €)', arg: bad.id } });
  // v1.21: fest zugeordnetes Fahrzeug-Inventar reicht im Lager nicht (Auto-Auffüllung nur, wenn noch Bestand da ist)
  { const used = new Set(shiftGear(s).map((g) => g.vehicleId).filter((x): x is string => !!x));
    for (const vid of used) { const wn = wornItems(s, 0.6).filter((x) => x.vehicleId === vid); const vv = s.fleet.find((x) => x.id === vid); if (wn.length && vv) out.push({ id: `VW:${vid}`, icon: '🔧', text: `${vv.modelName}: ${wn.map((x) => `${x.label} ${conditionPct(x.wear)} %`).join(', ')}${wn.some((x) => x.blocksBonus) ? ' – verschlissene Teile bringen keinen Bonus mehr' : ' – bald verschlissen'}.`, fix: { id: 'GEAR_SERVICE', label: 'Instand setzen', arg: vid } }); }
    for (const vid of used) { const sh = vehStatus(s, vid).filter((x) => !x.ok); const v = s.fleet.find((x) => x.id === vid); if (sh.length && v) out.push({ id: `VG:${vid}`, icon: '🧰', text: `${v.modelName}: Inventar fehlt im Lager (${sh.map((x) => `${x.short}× ${x.item.ref === 'set' ? 'PSA' : x.item.ref}`).join(', ')}) – Einsätze laufen ohne die Zeit-/Ermüdungsvorteile.`, fix: { id: 'GO_FLEET', label: 'Zum Fuhrpark' } }); } }
  // v1.26: Objekt-Eigenheiten und Konflikt-Paare dieser Schicht
  { let n = 0; const now = s.contracts.filter((c) => !c.subcontractedToPartner && runsNow(s, c));
    for (const c of now) { const emp = s.employees.find((x) => x.id === c.assignedEmployeeId); if (!emp || n >= 2) continue; const sf = siteFx(s, c, emp, s.shift); if (sf.notes.length) { n += 1; out.push({ id: `S:${c.id}`, icon: SITE_INFO[sf.notes[0].includes('Zutritt') ? 'ZUGANG' : sf.notes[0].includes('Reinigungszeit') ? 'ZEITFENSTER' : sf.notes[0].includes('Geruch') || sf.notes[0].includes('Duft') ? 'GERUCH' : 'DETAIL'].icon, text: `${c.offer.clientName}: ${sf.notes[0].replace(/^\S+\s/, '')} (${emp.name}) – Beschwerderisiko steigt.`, fix: { id: 'GO_STAFF', label: 'Wer passt?' } }); } }
    const pair = now.map((c) => c.assignedEmployeeId).find((id) => id && bondedNow(s, id, (b) => b <= -40)); if (pair) { const e = s.employees.find((x) => x.id === pair); out.push({ id: `P:${pair}`, icon: '⚡', text: `${e?.name ?? 'Ein Mitarbeiter'} arbeitet heute mit einem Konflikt-Partner – langsamer und schlechtere Qualität.`, fix: { id: 'GO_STAFF', label: 'Team prüfen' } }); } }
  { const ch = activeChallenge(s); if (ch?.id === 'MATERIAL' && ch.cap && ch.chem >= ch.cap * 0.85) out.push({ id: 'CH:mat', icon: '🧴', text: `Materialsparwoche: ${ch.chem.toFixed(1)} von ${ch.cap} L Chemie verbraucht – das Limit ist fast erreicht.`, fix: { id: 'GO_JOBS', label: 'Aufträge prüfen' } }); }
  // v1.27: weitere Engpässe (Hinweise ohne „kritisch“): Fahrzeug, Leitern, Chemie-Vorrat, Schlüsselkräfte
  { const now = s.contracts.filter((c) => !c.subcontractedToPartner && runsNow(s, c));
    if (now.length >= 3 && !s.fleet.length) out.push({ id: 'X:nocar', icon: '🚗', text: `${now.length} Einsätze ohne Fahrzeug – lange Wege, hoher Fahrtlohn.`, fix: { id: 'GO_BUY_CAR', label: 'Fahrzeug kaufen' } });
    for (const c of now) { const mm = mustMissing(s, c.offer.serviceType); if (mm.length) out.push({ id: `X:req:${c.id}`, icon: '🧰', text: `„${c.offer.title}“: Pflicht-Ausstattung fehlt (${mm.map((l) => l.name).join(', ')}) – Qualität sinkt deutlich.`, fix: { id: mm[0].buy === 'tech' ? 'GO_BUY_TECH' : mm[0].buy === 'chem' ? 'GO_BUY_CHEM' : 'GO_BUY_GEAR', label: 'Im Einkauf besorgen' } }); }
    const glass = now.filter((c) => c.offer.serviceType === 'GLAS' || c.offer.serviceType === 'FASSADE_SOLAR');
    if (glass.length && s.gear) { const lad = bestIn(s.gear, 'LADDER'); if (!lad || (s.gear.stock[lad.id] ?? 0) < 1) out.push({ id: 'X:ladder', icon: '🪜', text: `${glass.length} Glas-/Fassaden-Einsatz ohne Leiter – langsamer und ermüdender.`, fix: { id: 'GO_BUY_GEAR', label: 'Leiter kaufen' } }); }
    { const LAB: Record<string, string> = { MOP: 'Mopp', BUCKET: 'Eimer', CART: 'Wagen', BROOM: 'Besen', SQUEEGEE: 'Abzieher', LADDER: 'Leiter', PSA: 'PSA' };
      for (const sh of gearShortages(s, now.filter((c) => !c.subcontractedToPartner && !!c.assignedEmployeeId), needsPsa)) out.push({ id: `X:short:${sh.cat}`, icon: '🧰', text: `${LAB[sh.cat] ?? sh.cat}: ${sh.units}× vorhanden, aber ${sh.need} gleichzeitige Einsätze – ${sh.need - sh.units} Einsatz/Einsätze arbeiten ohne Bonus.`, fix: { id: 'GO_BUY_GEAR', label: 'Inventar kaufen' } }); }
    for (const c of now) { const e = s.employees.find((x) => x.id === c.assignedEmployeeId); if (!e || e.exhaustion < 85 || !SKILLS.some((k) => skillLevel(e, k) >= 3)) continue; out.push({ id: `X:fat:${e.id}`, icon: '😵', text: `${e.name} (Fachkraft) ist stark erschöpft (${Math.round(e.exhaustion)} %) – Qualität und Tempo leiden.`, fix: { id: 'GO_STAFF', label: 'Team prüfen' } }); break; } }
  const rw = runway(s);
  if (s.cash < 0) out.push({ id: 'C:neg', icon: '💸', text: `Kasse im Minus (${Math.round(s.cash)} €) – bald werden Löhne nicht mehr gedeckt.`, fix: { id: 'GO_BOOKS', label: 'Zur Buchhaltung' } });
  else if (rw.level === 'KRITISCH' && rw.days < 10) out.push({ id: 'C:low', icon: '💸', text: `Geld reicht nur noch ca. ${rw.days} Tage – Kassenloch droht.`, fix: { id: 'GO_BOOKS', label: 'Zur Buchhaltung' } });
  return out;
}
