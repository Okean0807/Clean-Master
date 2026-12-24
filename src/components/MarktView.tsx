import { trN } from '../i18n';
import { tr, nf } from '../i18n';
import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { acquireInfo } from '../engine/acquire';
import { useUiStore } from '../store/useUiStore';
import { liveCompetitors } from '../engine/competitors';
import { SIZE_INFO, fleetOf, sizeOf } from '../engine/growth';
import { COMPETITORS } from '../data/catalog';
import { checkBuyout } from '../engine/tenderEngine';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, PageHeader, eur } from './ui';
import { firmViews } from '../engine/world';
import { STANCE_LABEL } from '../engine/worldTypes';
import { FirmLive } from './MarketNews';

const TIER = { DUMPING: 'Dumping', SUB_PARTNER: 'Subunternehmer', FAMILIENBETRIEB: 'Familienbetrieb', SPEZIALIST: 'Spezialist', KONZERN: 'Konzern' } as const;
const TIER_TONE = { DUMPING: 'red', SUB_PARTNER: 'sky', FAMILIENBETRIEB: 'green', SPEZIALIST: 'violet', KONZERN: 'amber' } as const;
const trend = (a: number, b: number) => (a > b ? <span className="text-emerald-400"> ▲</span> : a < b ? <span className="text-rose-400"> ▼</span> : null);

export default function MarktView() {
  const s = useGameStore();
  const firms = liveCompetitors(s);
  const views = firmViews(s);
  const stanceOfId = (id: string) => views.find((v) => v.id === id);
  const wf = views.filter((v) => v.kind === 'WORLD');
  const hot = s.offers.filter((o) => o.hotFrom).length;
  return (
    <div>
      <PageHeader title="🏆 Konkurrenz & Übernahmen (M&A)" hint="Hier siehst du die Konkurrenz und kannst Firmen kaufen. Für Fortgeschrittene.">{tr('Übernommene Firmen scheiden aus Ausschreibungen aus, liefern 50 % ihres Monatsgewinns und arbeiten als Subunternehmer für nur 10 % Abzug. Dumping-Firmen zu kaufen schadet dem Ruf.')}</PageHeader>
      {wf.length > 0 && (
        <Card className="mb-4" title="🏙 Lebendige Stadt" subtitle={`Neue Firmen kommen und gehen${hot ? ` · ${hot} heiße Anfrage(n) im Aufträge-Tab (🔥)` : ''}`}>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {wf.map((v) => (
              <div key={v.id} className={`subcard p-2.5 text-sm ${v.status === 'INSOLVENT' ? 'opacity-50' : ''}`}>
                <div className="flex flex-wrap items-center gap-1.5"><b>{v.icon} {v.name}</b></div>
                <div className="mt-1 flex flex-wrap gap-1"><Badge tone="slate">{v.label}</Badge><Badge tone={STANCE_LABEL[v.stance].tone}>{STANCE_LABEL[v.stance].icon} {STANCE_LABEL[v.stance].label}</Badge>{v.status === 'KRISE' && <Badge tone="amber">⚠ in der Krise</Badge>}{v.status === 'INSOLVENT' && (v.acquiredBy ? <Badge tone="amber">🤝 übernommen</Badge> : <Badge tone="red">insolvent</Badge>)}</div>
                <div className="mt-1 text-xs text-slate-400">{v.text}</div>
                <FirmLive id={v.id} />
                <div className="mt-1 text-xs text-slate-300">{tr(`Ruf ${v.reputation} · Preis ×${nf(v.priceMultiplier, 2)} · ${v.employees} MA · seit Tag ${(v.since ?? 0) + 1}`)}</div>
                {(() => { const w = s.world.firms.find((x) => x.id === v.id); if (!w) return null; const sz = SIZE_INFO[sizeOf(w)]; const recent = w.lastGrowth !== undefined && s.day - w.lastGrowth <= 45; return <div className="mt-1 flex flex-wrap items-center gap-1 text-xs" data-testid="firm-growth"><Badge tone={w.employees >= 12 ? 'amber' : 'slate'}>{sz.icon} {sz.label}</Badge><span className="text-slate-400">🚐 {trN(fleetOf(w), 'Fahrzeuge')}</span>{recent && <Badge tone="green">📈 wächst</Badge>}{w.employees >= 12 && stanceOfId(v.id)?.stance === 'KONKURRENT' && <Badge tone="red" title="Zuschlagschance im Stadtteil −2 %, wirbt häufiger Personal ab">Druck im Stadtteil</Badge>}{w.employees >= 12 && stanceOfId(v.id)?.stance !== 'KONKURRENT' && <Badge tone="sky" title="Überlauf-Aufträge/Partnerschaft möglich">Partner-Chance</Badge>}</div>; })()}
                {(() => { const q = acquireInfo(s, v.id); if (!q) return null; return (
                  <div className="mt-2 rounded-lg border border-amber-700/50 bg-amber-950/30 p-2 text-xs" data-testid="acquire-box">
                    <div className="font-medium text-amber-200">🏷 Zum Verkauf – schwach, aber mit Substanz</div>
                    <div className="mt-0.5 text-slate-300">Preis {eur(q.price)} · {trN(q.staff, 'Fachkräfte')} · {trN(q.machines, 'Geräte')} · {trN(q.contracts, 'Verträge')}</div>
                    {q.reasons.length > 0 && <ul className="mt-1 list-disc pl-4 text-rose-300">{q.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
                    <div className="mt-1.5"><Btn size="sm" disabled={!q.ok} onClick={() => { confirmThen({ title: `${q.name} übernehmen?`, cost: `Kaufpreis ${eur(q.price)}`, effects: ['Übernimmt Fachkräfte, Geräte und Verträge der Firma', 'Kasse sinkt sofort'], okLabel: 'Übernehmen' }, () => { const r = s.acquireFirm(v.id); useUiStore.getState().flash(r.message, r.ok ? 'green' : 'red'); }); }}>Übernehmen ({eur(q.price)})</Btn></div>
                  </div>); })()}
              </div>
            ))}
          </div>
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {firms.map((f) => {
          const base = COMPETITORS.find((x) => x.id === f.id)!;
          const live = s.market[f.id];
          const owned = s.ownedFirms.includes(f.id);
          const buyer = f.acquiredBy ? firms.find((x) => x.id === f.acquiredBy) : undefined;
          const chk = checkBuyout(s, f.id);
          return (
            <Card key={f.id} className={f.acquiredBy ? 'opacity-60' : ''} tone={owned ? 'green' : undefined}
              title={<span className="flex flex-wrap items-center gap-1.5">{f.name}<Badge tone={TIER_TONE[f.tier]}>{TIER[f.tier]}</Badge></span>} subtitle={tr(f.specialty)}>
              <div className="mb-2 flex flex-wrap gap-1">
                {owned && <Badge tone="green">in Besitz</Badge>}
                {!owned && !f.acquiredBy && stanceOfId(f.id) && <Badge tone={STANCE_LABEL[stanceOfId(f.id)!.stance].tone} title={`Beziehung ${stanceOfId(f.id)!.rel}`}>{STANCE_LABEL[stanceOfId(f.id)!.stance].icon} {STANCE_LABEL[stanceOfId(f.id)!.stance].label}</Badge>}
                {buyer && <Badge>von {buyer.name} übernommen</Badge>}{f.acquiredBy === 'INSOLVENZ' && <Badge tone="red">🏚 Insolvenz</Badge>}
                {!f.acquiredBy && live?.mood === 'AGGRESSIV' && <Badge tone="red" title="Preissenkung und aggressives Abwerben">Preiskampf</Badge>}
                {!f.acquiredBy && (live?.grudge ?? 0) > 0 && <Badge tone="amber" title="Groll gegen dich – wirbt häufiger deine Kunden ab">Groll {live!.grudge}</Badge>}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">Ruf</dt><dd className={`text-base font-bold ${f.reputation >= 70 ? 'text-emerald-400' : f.reputation >= 45 ? 'text-slate-100' : 'text-rose-400'}`}>{f.reputation}{trend(f.reputation, base.reputation)}</dd></div>
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">{tr('Preis ×')}</dt><dd className="text-base font-bold">{nf(f.priceMultiplier, 2)}{trend(base.priceMultiplier, f.priceMultiplier)}</dd></div>
                <div className="subcard p-1.5"><dt className="text-[0.625rem] uppercase text-slate-400">Mitarbeiter</dt><dd className="text-base font-bold">{f.employeesCount}</dd></div>
              </dl>
              {!f.acquiredBy && <FirmLive id={f.id} />}
              <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs text-slate-400"><span>{tr(`Gewinn ${eur(f.monthlyProfit)}/Monat`)}</span><span>{tr(`${f.contractsCount} Objekte`)}</span><span>{f.canActAsSubcontractor ? tr(`Sub-Abzug ${owned ? 10 : f.subcontractorCutPercent} %`) : tr('kein Subunternehmer')}</span></div>
              {!owned && !f.acquiredBy && (
                <div className="mt-3">
                  <Btn className="w-full" disabled={!chk.ok} onClick={() => { const r = s.buyFirm(f.id); if (!r.ok) notify(r.message, r.ok); }}>{tr('Übernehmen')} · {eur(f.buyoutPrice)}</Btn>
                  {!chk.ok && <div className="mt-1 text-xs text-slate-500">{tr(chk.reason ?? '')}</div>}
                  {chk.ok && <div className="mt-1 text-xs text-slate-500">{tr(`Rendite ≈ ${Math.round(((f.monthlyProfit * 0.5 * 12) / f.buyoutPrice) * 100)} % pro Jahr`)}</div>}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
