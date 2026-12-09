import { CAR_DEALER_OFFERS, HQ_PREMISES, HQ_UPGRADES, OFFICE_STAFF_CANDIDATES } from '../data/catalog';
import type { HqUpgradeId } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, PageHeader, eur } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) alert(r.message); };

export default function BueroView() {
  const s = useGameStore();
  const pc = !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC');
  return (
    <div>
      <PageHeader title="🏢 Standort & Büro" hint="Hier kaufst du Fahrzeuge, Module, Werbung und Büropersonal. Das kostet jetzt Geld und zahlt sich später aus.">Investitionen kosten sofort Geld, zahlen sich aber über Qualität, Wegezeit oder neue Anfragen aus.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Standort: ${s.hq ? HQ_PREMISES[s.hq.premiseType].label : ''}`} subtitle="Einmalige Module für deinen Firmensitz.">
          <ul className="space-y-1.5">
            {(Object.keys(HQ_UPGRADES) as HqUpgradeId[]).map((k) => {
              const done = s.hq?.installedUpgrades.includes(k);
              return (
                <li key={k} className="subcard flex items-center gap-2 p-2.5 text-sm">
                  <div className="min-w-0 flex-1"><div className="font-medium">{HQ_UPGRADES[k].label}</div><div className="text-xs text-slate-400">{HQ_UPGRADES[k].description}</div></div>
                  {done ? <Badge tone="green">✓ installiert</Badge> : <Btn size="sm" onClick={() => say(s.installUpgrade(k))}>{eur(HQ_UPGRADES[k].cost)}</Btn>}
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="🖥 Büro-PC: Werbung" subtitle="Wöchentliche Kosten – mehr Anfragen, aber nur nützlich, wenn du Kapazität hast." right={!pc && <Badge tone="amber">Besprechungsraum & PC nötig</Badge>}>
          <ul className="space-y-1.5">
            {s.marketing.map((m) => (
              <li key={m.id} className={`subcard flex items-center gap-2 p-2.5 text-sm ${m.active ? 'ring-1 ring-emerald-700' : ''}`}>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5 font-medium">{m.title}{m.active && <Badge tone="green">aktiv</Badge>}</div>
                  <div className="mt-1 flex flex-wrap gap-1"><Badge tone="red">💶 −{eur(m.weeklyCost)}/Woche</Badge><Badge tone="green">+{m.extraOffersPerCycle} Anfragen/Woche</Badge><Badge>Privat +{m.privatReachBonus}%</Badge><Badge>Gewerbe +{m.gewerbeReachBonus}%</Badge></div></div>
                <Btn size="sm" tone={m.active ? 'danger' : 'primary'} onClick={() => say(s.toggleMarketing(m.id))}>{m.active ? 'Stoppen' : 'Buchen'}</Btn>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="🗂 Büropersonal" subtitle="Senkt Wegezeit, verkürzt Zahlungsziele oder erhöht Angebotschancen.">
          <ul className="space-y-1.5">
            {OFFICE_STAFF_CANDIDATES.map((o) => {
              const hired = s.officeStaff.some((x) => x.id === o.id);
              return (
                <li key={o.id} className="subcard flex items-center gap-2 p-2.5 text-sm">
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5 font-medium">{o.name}<Badge tone="red">💶 −{eur(o.monthlySalaryGross)}/Monat</Badge></div><div className="text-xs text-slate-400">{o.description}</div></div>
                  {hired ? <Btn size="sm" tone="ghost" onClick={() => s.dismissOffice(o.id)}>Entlassen</Btn> : <Btn size="sm" onClick={() => say(s.hireOffice(o.id))}>Einstellen</Btn>}
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="🚗 Autohändler & Fuhrpark" subtitle={s.fleet.length ? `Aktuell: ${s.fleet.map((v) => v.modelName).join(' · ')}` : 'Noch kein Firmenfahrzeug – Anfahrt per ÖPNV dauert 1,7× länger.'}>
          <ul className="space-y-2">
            {CAR_DEALER_OFFERS.map((o) => (
              <li key={o.id} className="subcard p-2.5 text-sm">
                <div className="font-medium">{o.modelName} <span className="text-xs font-normal text-slate-400">· {o.dealerName}</span></div>
                <div className="text-xs text-slate-400">{o.description}</div>
                <div className="mt-2 grid grid-cols-2 gap-2"><Btn size="sm" onClick={() => say(s.acquireVehicle(o, 'BUY'))}>Kaufen · {eur(o.buyPrice)}</Btn><Btn size="sm" tone="ghost" onClick={() => say(s.acquireVehicle(o, 'LEASE'))}>Leasen · {eur(o.leaseDownPayment)} + {eur(o.monthlyLease)}/M</Btn></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
