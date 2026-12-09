import { useState } from 'react';
import type { PhGroup } from '../types/game';
import { CHEMICAL_CATALOG, MACHINE_CATALOG } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { ChemPassportView, MachinePassportView } from './Passport';
import { Badge, Bar, Btn, Card, Empty, PageHeader, eur, type Tone } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) alert(r.message); };
const PH: PhGroup[] = ['SAUER', 'NEUTRAL', 'ALKALISCH'];
const PH_TONE: Record<PhGroup, Tone> = { SAUER: 'red', NEUTRAL: 'green', ALKALISCH: 'sky' };

export default function LagerView() {
  const s = useGameStore();
  const [ph, setPh] = useState<PhGroup>('NEUTRAL');
  const hasTransporter = s.fleet.some((v) => v.canCarryHeavyMachines);
  return (
    <div>
      <PageHeader title="📦 Lager & Geräte" hint="Chemie und Maschinen. Ist die Chemie leer, leidet die Qualität.">Leeres Chemie-Lager kostet Qualität (−30 %) und Tempo. Geräte beschleunigen passende Leistungen, verschleißen aber und können ausfallen.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="🧴 Chemie-Lager" subtitle="Verbrauch je Einsatz = m² × Verschmutzung ÷ Verdünnung.">
          {s.chemicals.length === 0 && <Empty icon="🪣">Lager leer – kaufe unten Chemie ein.</Empty>}
          <div className="space-y-2">
            {s.chemicals.map((c) => {
              const b = CHEMICAL_CATALOG.find((x) => x.id === c.brandId)!;
              return (
                <div key={c.brandId + c.phGroup} className="subcard p-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-1"><span className="font-medium">{b.name}</span><span className="flex gap-1"><Badge tone={PH_TONE[c.phGroup]}>pH {c.phGroup}</Badge>{c.litersRemaining < 3 && <Badge tone="red">fast leer</Badge>}</span></div>
                  <Bar value={Math.min(100, (c.litersRemaining / 40) * 100)} tone={c.litersRemaining < 3 ? 'red' : c.litersRemaining < 10 ? 'amber' : 'green'} label="Vorrat" right={`${c.litersRemaining.toFixed(1)} L`} />
                  <ChemPassportView brand={b} focus={c.phGroup} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="🛒 Chemie einkaufen" subtitle="Wähle zuerst den pH-Bereich – er muss zur Oberfläche passen." right={<select aria-label="pH-Bereich" className="field !w-auto" value={ph} onChange={(e) => setPh(e.target.value as PhGroup)}>{PH.map((p) => <option key={p}>{p}</option>)}</select>}>
          <ul className="space-y-1.5">
            {CHEMICAL_CATALOG.map((c) => (
              <li key={c.id} className="subcard p-2 text-sm">
                <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.name}</div><div className="flex flex-wrap gap-1 text-[0.6875rem] text-slate-400"><span>1:{c.dilutionRatio}</span><span>pH {c.phTypical[ph]}</span>{c.ecoCertified && <Badge tone="green">🌿 Eco</Badge>}{c.disinfectionRki && <Badge tone="amber">✚ RKI</Badge>}{c.damageRiskModifier > 1.2 && <Badge tone="red">⚠ schadensanfällig</Badge>}</div></div>
                <Btn size="sm" tone="ghost" onClick={() => say(s.buyChemicals(c.id, ph, 1))}>+10 L · {eur(c.pricePer10L)}</Btn>
                </div>
                <ChemPassportView brand={c} focus={ph} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title={`⚙️ Eigene Geräte (${s.machines.length})`}>
          {s.machines.length === 0 && <Empty icon="🧽">Noch keine Geräte – Aufträge laufen von Hand.</Empty>}
          <div className="space-y-2">
            {s.machines.map((m) => (
              <div key={m.id} className="subcard p-2.5 text-sm">
                <div className="flex items-center justify-between gap-2"><b>{m.name}</b>{m.brokenDown ? <Badge tone="red">defekt</Badge> : <Badge tone={m.condition < 30 ? 'red' : m.condition < 60 ? 'amber' : 'green'}>{m.condition}%</Badge>}</div>
                <div className="my-1.5"><Bar value={m.condition} tone={m.condition < 30 ? 'red' : m.condition < 60 ? 'amber' : 'green'} /></div>
                <div className="flex gap-2"><Btn size="sm" tone="ghost" onClick={() => say(s.repairMachine(m.id))}>🔧 Reparieren/Warten</Btn><Btn size="sm" tone="ghost" onClick={() => say(s.sellMachine(m.id))}>Verkaufen</Btn></div>
                <MachinePassportView machine={m} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="🏪 Gerätehandel" right={!hasTransporter && <Badge tone="amber">🚚 Kein Transporter mit Rampe</Badge>}>
          <ul className="space-y-1.5">
            {MACHINE_CATALOG.map((m) => (
              <li key={m.id} className="subcard p-2 text-sm">
                <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{m.name}{m.requiresTransporter && ' 🚚'}</div><div className="flex flex-wrap gap-1 text-[0.6875rem] text-slate-400"><Badge tone="green">Tempo ×{m.speedFactor}</Badge><Badge tone={m.noiseDb > 78 ? 'amber' : 'slate'}>{m.noiseDb ? `${m.noiseDb} dB` : 'leise'}</Badge><Badge>{eur(m.maintenanceCostMonthly)}/Monat</Badge></div></div>
                <Btn size="sm" tone="ghost" onClick={() => say(s.buyMachine(m.id))}>{eur(m.price)}</Btn>
                </div>
                <MachinePassportView machine={m} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Scheuersauger/Hochdruck auf Parkett & Marmor erhöhen das Schadensrisiko. Laute Geräte (&gt; 78 dB) außerhalb der Tagschicht können Ärger mit dem Ordnungsamt bringen.</p>
        </Card>
      </div>
    </div>
  );
}
