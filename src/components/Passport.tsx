import type { ChemicalBrand, MachineItem, PhGroup } from '../types/game';
import { CHEM_PASSPORT, FOAM_LABEL, FRAGRANCE_LABEL, PH_LABEL, SURFACE_LABEL, dilutionText, machinePassport, phVariants } from '../data/passports';
import { Badge } from './ui';
import { NoiseGauge, PhScale, SectorChip } from './Visuals';
import Hint from './Hint';

const PH_TONE = { SAUER: 'red', NEUTRAL: 'green', ALKALISCH: 'sky' } as const;
const catLabel: Record<MachineItem['category'], string> = { MANUAL_SYSTEM: 'Handsystem', VACUUM: 'Sauger', SCRUBBER: 'Scheuersaugmaschine', EXTRACTOR: 'Sprühextraktor', OSMOSE: 'Osmose-System', STEAM: 'Dampfreiniger', SWEEPER: 'Kehrsaugmaschine', HOT_PRESSURE: 'Heißwasser-Hochdruck', WET_DRY: 'Nass-/Trockensauger', DRYER: 'Bautrockner', OZONE: 'Ozongenerator', HEPA: 'HEPA-Sicherheitssauger', FOAM: 'Schaum-/Desinfektionsgerät', PRESSURE_WASHER: 'Hochdruckreiniger' };

/** Aufklappbarer Chemie-Pass: Zusammensetzung/pH, Verdünnung, Aufgaben, Einsatzbereiche, Gefahren. `focus` hebt eine pH-Variante hervor. */
export function ChemPassportView({ brand, focus }: { brand: ChemicalBrand; focus?: PhGroup }) {
  const p = CHEM_PASSPORT[brand.id];
  return (
    <details className="group mt-1.5 rounded-lg bg-slate-900/70 text-xs">
      <summary className="cursor-pointer select-none px-2 py-1.5 text-sky-400 marker:text-slate-600">📋 Produktpass</summary>
      <div className="space-y-2 border-t border-slate-800 p-2 text-slate-300">
        <div><b className="text-slate-100">Zusammensetzung:</b> {p.composition}</div>
        <div className="flex flex-wrap gap-1">
          <Badge>Verdünnung {dilutionText(brand)}</Badge>
          <Badge>{FRAGRANCE_LABEL[brand.fragranceLevel]}</Badge><Badge>{FOAM_LABEL[brand.foamLevel]}</Badge>
          {brand.ecoCertified && <Badge tone="green">🌿 Eco-zertifiziert</Badge>}{brand.disinfectionRki && <Badge tone="amber">✚ RKI-Desinfektion</Badge>}{brand.allergenFree && <Badge tone="green">allergenarm</Badge>}
          <Badge tone={brand.damageRiskModifier > 1.1 ? 'red' : brand.damageRiskModifier < 0.9 ? 'green' : 'slate'}>Schadensrisiko ×{brand.damageRiskModifier}</Badge><Badge>Tempo ×{brand.speedFactor}</Badge>
        </div>
        <div><b className="text-slate-100">Aufgaben:</b> {p.tasks.join(' · ')}</div>
        <div className="rounded border border-violet-900/60 bg-violet-950/20 p-1.5 text-violet-200">🎓 Kurs „Chemie &amp; pH-Wert“ senkt das Schadensrisiko durch falschen pH um 40 %.</div>
        <div className="flex flex-wrap items-center gap-1"><b className="text-slate-100">Am besten für:</b>{p.sectors.map((x) => <SectorChip key={x} text={x} />)}</div>
        <div className="rounded border border-rose-900/60 bg-rose-950/20 p-1.5 text-rose-200"><b>⚠ Vorsicht:</b> {p.danger}</div>
        <div className="space-y-1">
          <b className="text-slate-100">pH-Varianten &amp; Oberflächen:<Hint title="pH-Wert" text="Sauer löst Kalk, alkalisch löst Fett, neutral ist schonend. Empfindliche Oberflächen (Marmor, Parkett) vertragen nicht jeden pH." /></b>
          {phVariants(brand).map((v) => (
            <div key={v.group} className={`rounded border p-1.5 ${focus === v.group ? 'border-sky-600' : 'border-slate-800'}`}>
              <Badge tone={PH_TONE[v.group]}>pH {v.ph} · {PH_LABEL[v.group]}</Badge>
              <PhScale ph={v.group} value={Number.parseFloat(String(v.ph).replace(',', '.').split(/[–-]/)[0]) || undefined} />
              <div className="mt-1"><span className="text-emerald-400">✓ ideal:</span> {v.ideal.map((x) => SURFACE_LABEL[x]).join(', ') || '–'}</div>
              {v.ok.length > 0 && <div><span className="text-slate-400">○ ok:</span> {v.ok.map((x) => SURFACE_LABEL[x]).join(', ')}</div>}
              {v.avoid.length > 0 && <div><span className="text-rose-400">✗ meiden:</span> {v.avoid.map((x) => SURFACE_LABEL[x]).join(', ')}</div>}
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

/** Aufklappbarer Geräte-Pass: Zweck, Leistung, Lautstärke, Energie, Verschleiß, Einsatzbereiche. */
export function MachinePassportView({ machine }: { machine: MachineItem }) {
  const p = machinePassport(machine);
  return (
    <details className="group mt-1.5 rounded-lg bg-slate-900/70 text-xs">
      <summary className="cursor-pointer select-none px-2 py-1.5 text-sky-400 marker:text-slate-600">📋 Gerätepass</summary>
      <div className="space-y-2 border-t border-slate-800 p-2 text-slate-300">
        <div><b className="text-slate-100">{catLabel[machine.category]}:</b> {p.purpose}</div>
        <div className="rounded border border-violet-900/60 bg-violet-950/20 p-1.5 text-violet-200">🎓 Kurs „Maschinen &amp; Lärm“: Tempo +5 %, Verschleiß −30 %.</div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          <div className="min-w-0 rounded bg-slate-950 p-1.5"><div className="truncate text-[0.625rem] uppercase text-slate-500">Leistung</div><b>{p.powerW ? `${p.powerW} W` : 'manuell'}</b></div>
          <div className="min-w-0 rounded bg-slate-950 p-1.5"><div className="truncate text-[0.625rem] uppercase text-slate-500">Flächenleistung</div><b>≈ {p.m2PerHour} m²/h</b></div>
          <div className="min-w-0 rounded bg-slate-950 p-1.5"><div className="truncate text-[0.625rem] uppercase text-slate-500">Lärm</div><b className={machine.noiseDb > 78 ? 'text-amber-400' : ''}>{machine.noiseDb ? `${machine.noiseDb} dB` : 'lautlos'}</b></div>
          <div className="min-w-0 rounded bg-slate-950 p-1.5"><div className="truncate text-[0.625rem] uppercase text-slate-500">Verschleiß</div><b className={machine.condition < 40 ? 'text-rose-400' : ''}>{machine.condition}% Zustand</b></div>
        </div>
        <div><b className="text-slate-100">Energie:</b> {p.power}{machine.weightKg ? ` · ${machine.weightKg} kg` : ''}{machine.tankLiters ? ` · Tank ${machine.tankLiters} L` : ''} · Wartung {machine.maintenanceCostMonthly} €/Monat</div>
        <div className="flex flex-wrap items-center gap-1"><b className="text-slate-100">Am effektivsten für:</b>{p.sectors.map((x) => <SectorChip key={x} text={x} />)}</div>
        <NoiseGauge db={machine.noiseDb} />
        <div className="rounded border border-amber-900/60 bg-amber-950/20 p-1.5 text-amber-200"><b>Nicht geeignet:</b> {p.notFor}{machine.requiresTransporter && ' · braucht Transporter mit Rampe.'}</div>
      </div>
    </details>
  );
}
