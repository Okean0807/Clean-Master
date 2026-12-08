import { useMemo, useState } from 'react';
import type { FounderSetup, HqPremiseType, HqUpgradeId, ScenarioId } from '../types/game';
import { CAPITAL_TIERS, HQ_PREMISES, HQ_UPGRADES, SCENARIOS } from '../data/catalog';
import { startingCash, TRANSPORT_OPTIONS } from '../engine/scenarios';
import { generateCity, DISTRICT_LABEL } from '../engine/cityGenerator';
import { useGameStore } from '../store/useGameStore';
import { Btn, Card, Term, eur } from './ui';

const field = 'w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm';

function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string; hint?: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`rounded border p-2 text-left text-sm ${value === o.v ? 'border-emerald-500 bg-emerald-950' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
          <div className="font-medium">{o.label}</div>
          {o.hint && <div className="text-xs text-slate-400">{o.hint}</div>}
        </button>
      ))}
    </div>
  );
}

export default function StartWizard() {
  const startGame = useGameStore((s) => s.startGame);
  const [seed, setSeed] = useState(0);
  const city = useMemo(() => generateCity(Math.random), [seed]);
  const [scenarioId, setScenarioId] = useState<ScenarioId>('FREIES_SPIEL');
  const [companyName, setCompanyName] = useState('Glanz & Gloria Gebäudeservice');
  const [founderName, setFounderName] = useState('Alex Berg');
  const [hasAusbildung, setAus] = useState(true);
  const [hasExperience, setExp] = useState(false);
  const [capitalTier, setCap] = useState<FounderSetup['capitalTier']>('MITTELWEG');
  const [germanLevel, setGer] = useState<FounderSetup['germanLevel']>('B2_C1');
  const [taxStatus, setTax] = useState<FounderSetup['taxStatus']>('KLEINUNTERNEHMER');
  const [hqDistrictId, setHqD] = useState('');
  const [hqPremiseType, setPrem] = useState<HqPremiseType>('GEWERBE_BOX');
  const [transport, setTransport] = useState<NonNullable<FounderSetup['transport']>>('PRIVAT_KOMBI');
  const [mods, setMods] = useState<HqUpgradeId[]>([]);

  const districtId = city.districts.some((d) => d.id === hqDistrictId) ? hqDistrictId : city.districts[0].id;
  const cashLeft = startingCash({ scenarioId, capitalTier, hqPremiseType, transport, hqUpgrades: mods });
  const valid = companyName.trim().length > 2 && founderName.trim().length > 1 && cashLeft >= 0;
  const toggleMod = (m: HqUpgradeId) => setMods((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));

  const submit = () =>
    startGame({
      scenarioId, companyName: companyName.trim(), founderName: founderName.trim(), hasAusbildung, hasExperience,
      capitalTier, germanLevel, taxStatus, hqDistrictId: districtId, hqPremiseType, transport, hqUpgrades: mods,
      cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix,
    });

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Clean-Master · Gründung</h1>
      <Card title="1 · Szenario">
        <Choice value={scenarioId} onChange={setScenarioId} options={(Object.keys(SCENARIOS) as ScenarioId[]).map((k) => ({ v: k, label: SCENARIOS[k].label, hint: SCENARIOS[k].description }))} />
      </Card>
      <Card title="2 · Gründer">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Firmenname<input className={field} value={companyName} onChange={(e) => setCompanyName(e.target.value)} /></label>
          <label className="text-sm">Dein Name<input className={field} value={founderName} onChange={(e) => setFounderName(e.target.value)} /></label>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Choice value={hasAusbildung ? 'A' : 'Q'} onChange={(v) => setAus(v === 'A')} options={[{ v: 'A', label: 'Ausbildung', hint: 'Gebäudereiniger/in – Chemie & Qualität +' }, { v: 'Q', label: 'Quereinsteiger', hint: 'Kein Fachwissen, dafür flexibel' }]} />
          <Choice value={hasExperience ? 'E' : 'N'} onChange={(v) => setExp(v === 'E')} options={[{ v: 'E', label: 'Berufserfahrung', hint: 'Tempo & Routine +' }, { v: 'N', label: 'Keine Erfahrung' }]} />
          <Choice value={germanLevel} onChange={setGer} options={[{ v: 'B2_C1', label: 'Deutsch B2/C1', hint: 'Bessere Kundengespräche' }, { v: 'A2_B1', label: 'Deutsch A2/B1', hint: 'Kundenumgang −' }]} />
          <Choice value={taxStatus} onChange={setTax} options={[{ v: 'KLEINUNTERNEHMER', label: 'Kleinunternehmer § 19 UStG', hint: 'Keine USt. auf Rechnungen' }, { v: 'REGELBESTEUERUNG', label: '19 % Regelbesteuerung', hint: 'USt. wird durchgereicht und abgeführt' }]} />
        </div>
        <div className="mt-3">
          <Choice value={capitalTier} onChange={setCap} options={(Object.keys(CAPITAL_TIERS) as FounderSetup['capitalTier'][]).map((k) => ({ v: k, label: CAPITAL_TIERS[k].label, hint: `Start ${eur(CAPITAL_TIERS[k].cash)}${CAPITAL_TIERS[k].debt ? ` · Schulden ${eur(CAPITAL_TIERS[k].debt)}` : ''}` }))} />
        </div>
        <p className="mt-2 text-xs text-slate-500">Begriffe: <Term k="Kleinunternehmer" /> · <Term k="Regelbesteuerung" /> · <Term k="Privatentnahme" /></p>
      </Card>
      <Card title={`3 · Stadt ${city.cityName}`} right={<Btn tone="ghost" onClick={() => setSeed((x) => x + 1)}>Neue Stadt würfeln</Btn>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-400"><th className="p-1">Wahl</th><th>Bezirk</th><th>Klasse</th><th>Preisniveau</th>{city.districts.map((d) => <th key={d.id} className="px-1 text-xs">{d.name.slice(0, 6)}</th>)}</tr></thead>
            <tbody>
              {city.districts.map((d) => (
                <tr key={d.id} className="border-t border-slate-800">
                  <td className="p-1"><input type="radio" checked={districtId === d.id} onChange={() => setHqD(d.id)} /></td>
                  <td>{d.name}</td><td>{DISTRICT_LABEL[d.incomeClass]}</td><td>×{d.priceMultiplier}</td>
                  {city.districts.map((o) => <td key={o.id} className="px-1 text-center text-xs text-slate-400">{city.travelMatrix[d.id][o.id]}′</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-slate-500"><Term k="Wegezeit" /> in Minuten zwischen den Bezirken. Dein Standort bestimmt die Anfahrt zu jedem Auftrag.</p>
      </Card>
      <Card title="4 · Firmensitz & Fuhrpark">
        <Choice value={hqPremiseType} onChange={setPrem} options={(Object.keys(HQ_PREMISES) as HqPremiseType[]).map((k) => ({ v: k, label: HQ_PREMISES[k].label, hint: `${HQ_PREMISES[k].baseRent ? `${eur(HQ_PREMISES[k].baseRent)}/Monat` : 'keine Miete'} · max. ${HQ_PREMISES[k].maxContracts} Verträge` }))} />
        <div className="mt-3"><Choice value={transport} onChange={setTransport} options={(Object.keys(TRANSPORT_OPTIONS) as (keyof typeof TRANSPORT_OPTIONS)[]).map((k) => ({ v: k, label: TRANSPORT_OPTIONS[k].label, hint: TRANSPORT_OPTIONS[k].hint }))} /></div>
      </Card>
      <Card title="5 · Module für die Basis (optional)">
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(HQ_UPGRADES) as HqUpgradeId[]).map((m) => (
            <label key={m} className={`flex cursor-pointer gap-2 rounded border p-2 text-sm ${mods.includes(m) ? 'border-emerald-500 bg-emerald-950' : 'border-slate-700 bg-slate-900'}`}>
              <input type="checkbox" checked={mods.includes(m)} onChange={() => toggleMod(m)} />
              <span><b>{HQ_UPGRADES[m].label}</b> · {eur(HQ_UPGRADES[m].cost)}<div className="text-xs text-slate-400">{HQ_UPGRADES[m].description}</div></span>
            </label>
          ))}
        </div>
        <p className={`mt-3 text-sm ${cashLeft < 0 ? 'text-rose-400' : 'text-slate-300'}`}>Startkasse nach Kaution, Fahrzeug und Modulen: <b>{eur(cashLeft)}</b>{cashLeft < 0 && ' – zu teuer, wähle weniger aus.'}</p>
      </Card>
      <Btn onClick={submit} disabled={!valid} className="w-full py-3 text-base">Firma gründen</Btn>
    </div>
  );
}
