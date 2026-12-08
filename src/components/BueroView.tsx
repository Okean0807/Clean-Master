import { CAR_DEALER_OFFERS, CHEMICAL_CATALOG, HQ_PREMISES, HQ_UPGRADES, MACHINE_CATALOG, OFFICE_STAFF_CANDIDATES } from '../data/catalog';
import type { HqUpgradeId } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, eur } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) alert(r.message); };

export default function BueroView() {
  const s = useGameStore();
  const pc = !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC');
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={`Standort: ${s.hq ? HQ_PREMISES[s.hq.premiseType].label : ''}`}>
        <div className="space-y-1">
          {(Object.keys(HQ_UPGRADES) as HqUpgradeId[]).map((k) => {
            const done = s.hq?.installedUpgrades.includes(k);
            return (
              <div key={k} className="flex items-center justify-between border-t border-slate-800 py-1.5 text-sm first:border-0">
                <span><b>{HQ_UPGRADES[k].label}</b> <span className="text-xs text-slate-400">{HQ_UPGRADES[k].description}</span></span>
                {done ? <Badge tone="green">installiert</Badge> : <Btn onClick={() => say(s.installUpgrade(k))}>{eur(HQ_UPGRADES[k].cost)}</Btn>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="🖥 Büro-PC: Werbung" right={!pc && <Badge tone="amber">Besprechungsraum & PC nötig</Badge>}>
        {s.marketing.map((m) => (
          <div key={m.id} className="flex items-center justify-between border-t border-slate-800 py-1.5 text-sm first:border-0">
            <span>{m.title}<div className="text-xs text-slate-400">{eur(m.weeklyCost)}/Woche · +{m.extraOffersPerCycle} Anfragen/Woche · Privat +{m.privatReachBonus}% · Gewerbe +{m.gewerbeReachBonus}%</div></span>
            <Btn tone={m.active ? 'danger' : 'primary'} onClick={() => say(s.toggleMarketing(m.id))}>{m.active ? 'Stoppen' : 'Buchen'}</Btn>
          </div>
        ))}
      </Card>

      <Card title="Büropersonal">
        {OFFICE_STAFF_CANDIDATES.map((o) => {
          const hired = s.officeStaff.some((x) => x.id === o.id);
          return (
            <div key={o.id} className="flex items-center justify-between border-t border-slate-800 py-1.5 text-sm first:border-0">
              <span>{o.name}<div className="text-xs text-slate-400">{eur(o.monthlySalaryGross)}/Monat · {o.description}</div></span>
              {hired ? <Btn tone="ghost" onClick={() => s.dismissOffice(o.id)}>Entlassen</Btn> : <Btn onClick={() => say(s.hireOffice(o.id))}>Einstellen</Btn>}
            </div>
          );
        })}
      </Card>

      <Card title="Autohändler & Fuhrpark">
        <div className="mb-2 text-sm text-slate-300">Fuhrpark: {s.fleet.map((v) => v.modelName).join(' · ')}</div>
        {CAR_DEALER_OFFERS.map((o) => (
          <div key={o.id} className="border-t border-slate-800 py-1.5 text-sm first:border-0">
            <b>{o.modelName}</b> <span className="text-xs text-slate-400">({o.dealerName})</span>
            <div className="text-xs text-slate-400">{o.description}</div>
            <div className="mt-1 flex gap-2"><Btn onClick={() => say(s.acquireVehicle(o, 'BUY'))}>Kaufen {eur(o.buyPrice)}</Btn><Btn tone="ghost" onClick={() => say(s.acquireVehicle(o, 'LEASE'))}>Leasen {eur(o.leaseDownPayment)} + {eur(o.monthlyLease)}/M</Btn></div>
          </div>
        ))}
      </Card>

      <Card title="Katalog: Chemie (Info)">
        <table className="w-full text-xs"><thead><tr className="text-left text-slate-400"><th>Marke</th><th>€/10 L</th><th>Verd.</th><th>pH (S/N/A)</th><th>Schaum</th><th>Flags</th></tr></thead><tbody>
          {CHEMICAL_CATALOG.map((c) => <tr key={c.id} className="border-t border-slate-800"><td>{c.name}</td><td>{c.pricePer10L}</td><td>1:{c.dilutionRatio}</td><td>{c.phTypical.SAUER}/{c.phTypical.NEUTRAL}/{c.phTypical.ALKALISCH}</td><td>{c.foamLevel}</td><td>{c.ecoCertified && '🌿'}{c.disinfectionRki && '✚'}{c.damageRiskModifier > 1.2 && '⚠'}</td></tr>)}
        </tbody></table>
      </Card>
      <Card title="Katalog: Maschinen (Info)">
        <table className="w-full text-xs"><thead><tr className="text-left text-slate-400"><th>Modell</th><th>Preis</th><th>Tempo</th><th>dB</th><th>Wartung/M</th></tr></thead><tbody>
          {MACHINE_CATALOG.map((m) => <tr key={m.id} className="border-t border-slate-800"><td>{m.name}{m.requiresTransporter && ' 🚚'}</td><td>{eur(m.price)}</td><td>×{m.speedFactor}</td><td>{m.noiseDb || '–'}</td><td>{eur(m.maintenanceCostMonthly)}</td></tr>)}
        </tbody></table>
      </Card>
    </div>
  );
}
