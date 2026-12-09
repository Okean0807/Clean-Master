import { liveCompetitors } from '../engine/competitors';
import { COMPETITORS } from '../data/catalog';
import { checkBuyout } from '../engine/tenderEngine';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, PageHeader, Term, eur } from './ui';

const TIER = { DUMPING: 'Dumping', SUB_PARTNER: 'Subunternehmer', FAMILIENBETRIEB: 'Familienbetrieb', SPEZIALIST: 'Spezialist', KONZERN: 'Konzern' } as const;
const TIER_TONE = { DUMPING: 'red', SUB_PARTNER: 'sky', FAMILIENBETRIEB: 'green', SPEZIALIST: 'violet', KONZERN: 'amber' } as const;
const trend = (a: number, b: number) => (a > b ? <span className="text-emerald-400"> ▲</span> : a < b ? <span className="text-rose-400"> ▼</span> : null);

export default function MarktView() {
  const s = useGameStore();
  const firms = liveCompetitors(s);
  return (
    <div>
      <PageHeader title="🏆 Konkurrenz & Übernahmen (M&A)" hint="Hier siehst du die Konkurrenz und kannst Firmen kaufen. Für Fortgeschrittene.">Übernommene Firmen scheiden aus Ausschreibungen aus, liefern 50 % ihres Monatsgewinns und arbeiten als <Term k="Subunternehmer" /> für nur 10 % Abzug. Dumping-Firmen zu kaufen schadet dem Ruf.</PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {firms.map((f) => {
          const base = COMPETITORS.find((x) => x.id === f.id)!;
          const live = s.market[f.id];
          const owned = s.ownedFirms.includes(f.id);
          const buyer = f.acquiredBy ? firms.find((x) => x.id === f.acquiredBy) : undefined;
          const chk = checkBuyout(s, f.id);
          return (
            <Card key={f.id} className={f.acquiredBy ? 'opacity-60' : ''} tone={owned ? 'green' : undefined}
              title={<span className="flex flex-wrap items-center gap-1.5">{f.name}<Badge tone={TIER_TONE[f.tier]}>{TIER[f.tier]}</Badge></span>} subtitle={f.specialty}>
              <div className="mb-2 flex flex-wrap gap-1">
                {owned && <Badge tone="green">in Besitz</Badge>}
                {buyer && <Badge>von {buyer.name} übernommen</Badge>}
                {!f.acquiredBy && live?.mood === 'AGGRESSIV' && <Badge tone="red" title="Preissenkung und aggressives Abwerben">Preiskampf</Badge>}
                {!f.acquiredBy && (live?.grudge ?? 0) > 0 && <Badge tone="amber" title="Groll gegen dich – wirbt häufiger deine Kunden ab">Groll {live!.grudge}</Badge>}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">Ruf</dt><dd className={`text-base font-bold ${f.reputation >= 70 ? 'text-emerald-400' : f.reputation >= 45 ? 'text-slate-100' : 'text-rose-400'}`}>{f.reputation}{trend(f.reputation, base.reputation)}</dd></div>
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">Preis ×</dt><dd className="text-base font-bold">{f.priceMultiplier.toFixed(2)}{trend(base.priceMultiplier, f.priceMultiplier)}</dd></div>
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">Mitarbeiter</dt><dd className="text-base font-bold">{f.employeesCount}</dd></div>
              </dl>
              <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs text-slate-400"><span>Gewinn {eur(f.monthlyProfit)}/Monat</span><span>{f.contractsCount} Objekte</span><span>{f.canActAsSubcontractor ? `Sub-Abzug ${owned ? 10 : f.subcontractorCutPercent} %` : 'kein Subunternehmer'}</span></div>
              {!owned && !f.acquiredBy && (
                <div className="mt-3">
                  <Btn className="w-full" disabled={!chk.ok} onClick={() => { const r = s.buyFirm(f.id); if (!r.ok) alert(r.message); }}>Übernehmen · {eur(f.buyoutPrice)}</Btn>
                  {!chk.ok && <div className="mt-1 text-xs text-slate-500">{chk.reason}</div>}
                  {chk.ok && <div className="mt-1 text-xs text-slate-500">Rendite ≈ {Math.round(((f.monthlyProfit * 0.5 * 12) / f.buyoutPrice) * 100)} % pro Jahr</div>}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
