import { useState } from 'react';
import type { PhGroup } from '../types/game';
import { CHEMICAL_CATALOG, MACHINE_CATALOG } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { Badge, Bar, Btn, Card, eur } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) alert(r.message); };
const PH: PhGroup[] = ['SAUER', 'NEUTRAL', 'ALKALISCH'];

export default function LagerView() {
  const s = useGameStore();
  const [ph, setPh] = useState<PhGroup>('NEUTRAL');
  const hasTransporter = s.fleet.some((v) => v.canCarryHeavyMachines);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Chemie-Lager">
        {s.chemicals.length === 0 && <p className="text-sm text-slate-500">Lager leer.</p>}
        <div className="space-y-1 text-sm">
          {s.chemicals.map((c) => {
            const b = CHEMICAL_CATALOG.find((x) => x.id === c.brandId)!;
            return <div key={c.brandId + c.phGroup} className="grid grid-cols-3 items-center gap-2 border-t border-slate-800 py-1 first:border-0"><span>{b.name}</span><Badge tone={c.phGroup === 'NEUTRAL' ? 'green' : c.phGroup === 'SAUER' ? 'red' : 'sky'}>{c.phGroup}</Badge><span className={c.litersRemaining < 3 ? 'text-rose-400' : ''}>{c.litersRemaining.toFixed(1)} L</span></div>;
          })}
        </div>
        <p className="mt-2 text-xs text-slate-500">Verbrauch je Einsatz = m² × Verschmutzung ÷ Verdünnung. Leeres Lager: Qualität −30 %, Tempo −30 %.</p>
      </Card>

      <Card title="Chemie einkaufen" right={<select className="rounded border border-slate-700 bg-slate-900 p-1 text-sm" value={ph} onChange={(e) => setPh(e.target.value as PhGroup)}>{PH.map((p) => <option key={p}>{p}</option>)}</select>}>
        <table className="w-full text-xs"><thead><tr className="text-left text-slate-400"><th>Marke</th><th>€/10 L</th><th>Verd.</th><th>pH</th><th>Flags</th><th /></tr></thead><tbody>
          {CHEMICAL_CATALOG.map((c) => (
            <tr key={c.id} className="border-t border-slate-800">
              <td className="py-1">{c.name}</td><td>{c.pricePer10L}</td><td>1:{c.dilutionRatio}</td><td>{c.phTypical[ph]}</td>
              <td>{c.ecoCertified && '🌿'}{c.disinfectionRki && '✚'}{c.damageRiskModifier > 1.2 && '⚠'}</td>
              <td className="text-right"><Btn tone="ghost" onClick={() => say(s.buyChemicals(c.id, ph, 1))}>+10 L</Btn></td>
            </tr>
          ))}
        </tbody></table>
      </Card>

      <Card title={`Eigene Geräte (${s.machines.length})`}>
        {s.machines.length === 0 && <p className="text-sm text-slate-500">Noch keine Geräte – Aufträge laufen von Hand.</p>}
        {s.machines.map((m) => (
          <div key={m.id} className="border-t border-slate-800 py-2 text-sm first:border-0">
            <div className="flex items-center justify-between"><b>{m.name}</b>{m.brokenDown ? <Badge tone="red">defekt</Badge> : <span className="text-xs text-slate-400">Zustand {m.condition}%</span>}</div>
            <Bar value={m.condition} tone={m.condition < 30 ? 'rose' : m.condition < 60 ? 'amber' : 'emerald'} />
            <div className="mt-1 flex gap-2"><Btn tone="ghost" onClick={() => say(s.repairMachine(m.id))}>Reparieren/Warten</Btn><Btn tone="ghost" onClick={() => say(s.sellMachine(m.id))}>Verkaufen</Btn></div>
          </div>
        ))}
      </Card>

      <Card title="Gerätehandel" right={!hasTransporter && <Badge tone="amber">🚚 Kein Transporter mit Rampe</Badge>}>
        <table className="w-full text-xs"><thead><tr className="text-left text-slate-400"><th>Modell</th><th>Preis</th><th>Tempo</th><th>dB</th><th>Wartung/M</th><th /></tr></thead><tbody>
          {MACHINE_CATALOG.map((m) => (
            <tr key={m.id} className="border-t border-slate-800" title={`Geeignet für: ${m.suitableServices.join(', ')}`}>
              <td className="py-1">{m.name}{m.requiresTransporter && ' 🚚'}</td><td>{eur(m.price)}</td><td>×{m.speedFactor}</td><td>{m.noiseDb || '–'}</td><td>{eur(m.maintenanceCostMonthly)}</td>
              <td className="text-right"><Btn tone="ghost" onClick={() => say(s.buyMachine(m.id))}>Kaufen</Btn></td>
            </tr>
          ))}
        </tbody></table>
        <p className="mt-1 text-xs text-slate-500">Scheuersauger/Hochdruck auf Parkett & Marmor erhöhen das Schadensrisiko. Defekte Geräte fallen aus.</p>
      </Card>
    </div>
  );
}
