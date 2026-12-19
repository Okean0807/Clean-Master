import { HQ_PREMISES, HQ_UPGRADES, OFFICE_STAFF_CANDIDATES } from '../data/catalog';
import { notify } from '../store/notify';
import type { HqUpgradeId } from '../types/game';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, PageHeader, eur } from './ui';
import { tr } from '../i18n';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) notify(r.message, r.ok); };

export default function BueroView({ part }: { part: 'hq' | 'admin' }) {
  const s = useGameStore(useShallow((x) => ({ dismissOffice: x.dismissOffice, hireOffice: x.hireOffice, hq: x.hq, installUpgrade: x.installUpgrade, marketing: x.marketing, officeStaff: x.officeStaff, toggleMarketing: x.toggleMarketing })));
  const pc = !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC');
  return (
    <div>
      <PageHeader title={part === 'hq' ? '🏠 Dein Standort' : '🖥 Büro & Vertrieb'} hint="Investitionen kosten sofort Geld und zahlen sich später aus.">{part === 'hq' ? 'Einmalige Module für deinen Firmensitz.' : 'Werbung bringt Anfragen, Büropersonal spart Wegezeit und Zeit bei Rechnungen.'}</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        {part === 'hq' && (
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
        )}
        {part === 'admin' && (
        <Card title="🖥 Büro-PC: Werbung" subtitle="Wöchentliche Kosten – mehr Anfragen, aber nur nützlich, wenn du Kapazität hast." right={!pc && <Badge tone="amber">Besprechungsraum & PC nötig</Badge>}>
          <ul className="space-y-1.5">
            {s.marketing.map((m) => (
              <li key={m.id} className={`subcard flex items-center gap-2 p-2.5 text-sm ${m.active ? 'ring-1 ring-emerald-700' : ''}`}>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5 font-medium">{tr(m.title)}{m.active && <Badge tone="green">{tr('aktiv')}</Badge>}</div>
                  <div className="mt-1 flex flex-wrap gap-1"><Badge tone="red">{tr(`💶 −${eur(m.weeklyCost)}/Woche`)}</Badge><Badge tone="green">{tr(`+${m.extraOffersPerCycle} Anfragen/Woche`)}</Badge><Badge>{tr(`Privat +${m.privatReachBonus}%`)}</Badge><Badge>{tr(`Gewerbe +${m.gewerbeReachBonus}%`)}</Badge></div></div>
                <div className="flex shrink-0 flex-col items-end gap-0.5"><Btn size="sm" tone={m.active ? 'danger' : 'primary'} disabled={!pc && !m.active} data-testid={`mk-toggle-${m.id}`} onClick={() => say(s.toggleMarketing(m.id))}>{tr(m.active ? 'Stoppen' : 'Buchen')}</Btn>{!pc && !m.active && <span className="max-w-[9rem] text-right text-[0.625rem] text-amber-300" data-testid={`mk-why-${m.id}`}>{tr('Erst Besprechungsraum & Büro-PC am Standort bauen.')}</span>}</div>
              </li>
            ))}
          </ul>
        </Card>
        )}
        {part === 'admin' && (
        <Card title="🗂 Büropersonal" subtitle="Senkt Wegezeit, verkürzt Zahlungsziele oder erhöht Angebotschancen.">
          <ul className="space-y-1.5">
            {OFFICE_STAFF_CANDIDATES.map((o) => {
              const hired = s.officeStaff.some((x) => x.id === o.id);
              return (
                <li key={o.id} className="subcard flex items-center gap-2 p-2.5 text-sm">
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5 font-medium">{tr(o.name)}<Badge tone="red">{tr(`💶 −${eur(o.monthlySalaryGross)}/Monat`)}</Badge></div><div className="text-xs text-slate-400">{tr(o.description)}</div></div>
                  {hired ? <Btn size="sm" tone="ghost" onClick={() => s.dismissOffice(o.id)}>{tr('Entlassen')}</Btn> : <Btn size="sm" onClick={() => say(s.hireOffice(o.id))}>{tr('Einstellen')}</Btn>}
                </li>
              );
            })}
          </ul>
        </Card>
        )}
      </div>
    </div>
  );
}
