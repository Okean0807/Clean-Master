import { trN } from '../i18n';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { subPartners } from '../engine/subContract';
import { dealFmt, partnerReqRep, TERM_OPTIONS, type DealFmt, type DealOffer, type DealResult } from '../engine/partnerDeal';
import { liveCompetitors } from '../engine/competitors';
import { relOf } from '../engine/world';
import type { GameData } from '../types/state';
import { Badge, Btn, Card } from './ui';
import { tr } from '../i18n';
import { notify } from '../store/notify';
import { confirmThen } from './ConfirmModal';

const FMT_LABEL: Record<DealFmt, string> = { SUB: 'Subunternehmer', AID: 'Aushilfe', BOTH: 'Beides' };
const pill = (on: boolean) => `select-none rounded-lg px-2.5 py-1.5 text-xs ${on ? 'bg-accent-600 text-white' : 'bg-slate-900 text-slate-300'}`;

/** v1.64: Verhandlungsdialog – Partner-Abzug, Zahlungsziel, Format; der Partner nimmt an, macht ein Gegenangebot oder lehnt begründet ab. */
function NegotiateModal({ firmId, onClose }: { firmId: string; onClose: () => void }) {
  const s = useGameStore(); const g = s as unknown as GameData; const f = liveCompetitors(g).find((x) => x.id === firmId); const base = f?.subcontractorCutPercent ?? 20;
  const [o, setO] = useState<DealOffer>({ cut: Math.max(1, Math.round(base * 0.8)), termDays: 30, fmt: 'SUB' }); const [res, setRes] = useState<DealResult | null>(null); const [round, setRound] = useState<1 | 2>(1);
  if (!f) return null;
  const send = (offer: DealOffer, r: 1 | 2) => { const x = s.negotiatePartner(firmId, offer, r); setRes(x); setRound(x.kind === 'COUNTER' ? 2 : r); if (x.kind === 'COUNTER' && x.counter) setO(x.counter); };
  const done = res?.kind === 'ACCEPT' || res?.kind === 'REFUSE';
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Verhandeln')} data-testid="partner-nego" onClick={onClose}>
      <div className="card max-h-[88vh] w-full max-w-md space-y-3 overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-100">🤝 {tr('Verhandeln')}: {f.name}</h2>
        <p className="text-xs text-slate-400">{tr('Basis-Abzug')} −{base} % · {tr('Beziehung')} {relOf(g, firmId)} · {tr('Erwarteter Ruf')} ≥ {partnerReqRep(f.employeesCount, f.reputation) - 10} % ({tr('dein Ruf')} {Math.round(g.reputation)} %)</p>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-slate-300"><span>{tr('Partner-Abzug')}</span><b data-testid="nego-cut">−{o.cut} %</b></div>
          <div className="flex gap-2"><Btn tone="ghost" size="sm" disabled={done || o.cut <= 1} data-testid="nego-cut-minus" onClick={() => setO({ ...o, cut: o.cut - 1 })}>−1</Btn><Btn tone="ghost" size="sm" disabled={done || o.cut >= base} data-testid="nego-cut-plus" onClick={() => setO({ ...o, cut: o.cut + 1 })}>+1</Btn></div>
        </div>
        <div><div className="mb-1 text-xs text-slate-300">{tr('Zahlungsziel')}</div><div className="flex flex-wrap gap-1.5">{TERM_OPTIONS.map((d) => <button key={d} type="button" disabled={done} className={pill(o.termDays === d)} data-testid={`nego-term-${d}`} onClick={() => setO({ ...o, termDays: d })}>{trN(d, 'Tage')}</button>)}</div></div>
        <div><div className="mb-1 text-xs text-slate-300">{tr('Format')}</div><div className="flex flex-wrap gap-1.5">{(['SUB', 'AID', 'BOTH'] as DealFmt[]).map((x) => <button key={x} type="button" disabled={done} className={pill(o.fmt === x)} data-testid={`nego-fmt-${x}`} onClick={() => setO({ ...o, fmt: x })}>{tr(FMT_LABEL[x])}</button>)}</div></div>
        {res && <div className={`rounded-lg border p-2 text-sm ${res.kind === 'ACCEPT' ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200' : res.kind === 'COUNTER' ? 'border-amber-700 bg-amber-950/30 text-amber-200' : 'border-rose-800 bg-rose-950/30 text-rose-200'}`} data-testid="nego-result" data-kind={res.kind}><b>{res.kind === 'ACCEPT' ? tr('Einigung') : res.kind === 'COUNTER' ? tr('Gegenangebot') : tr('Abgelehnt')}</b><div className="mt-0.5 text-xs">{tr(res.message)}</div></div>}
        <div className="flex gap-2">
          {!done && <Btn tone="primary" data-testid="nego-send" onClick={() => send(o, round)}>{res?.kind === 'COUNTER' ? tr('Gegenangebot annehmen') : tr('Angebot senden')}</Btn>}
          <Btn tone="ghost" data-testid="nego-close" onClick={onClose}>{done ? tr('Schließen') : tr('Abbrechen')}</Btn>
        </div>
      </div>
    </div>
  );
}

/** Büro → Verwaltung → Partner: Subunternehmer-Rahmenverträge (v1.53.1), seit v1.64 verhandelbar. */
export default function PartnerContracts() {
  const s = useGameStore(); const cancel = useGameStore((x) => x.cancelSubContract); const g = s as unknown as GameData;
  const list = subPartners(g); const [nego, setNego] = useState<string | null>(null);
  return (
    <Card title={`🤝 ${tr('Partner & Rahmenverträge')}`} subtitle={tr('Aufträge an Subunternehmer und Aushilfe gehen nur mit unterzeichnetem Rahmenvertrag. Konditionen werden verhandelt; kündbar, solange kein Auftrag über den Partner läuft.')}>
      <div className="space-y-2" data-testid="partner-contracts">
        {list.length === 0 && <p className="text-xs text-slate-400">{tr('Noch keine Betriebe in der Stadt, die als Subunternehmer arbeiten.')}</p>}
        {list.map((f) => (
          <div key={f.id} className="subcard flex flex-wrap items-center justify-between gap-2 p-2" data-testid={`partner-${f.id}`}>
            <div className="min-w-0"><div className="text-sm font-medium">{f.name}</div><div className="text-xs text-slate-400">{tr('Partner-Abzug')} −{f.cut} %{f.signed ? ` · ${tr(FMT_LABEL[dealFmt(g, f.id)])}${g.partnerDeals?.[f.id] ? ` · ${trN(g.partnerDeals[f.id].termDays, 'Tage')}` : ''}` : ''}</div></div>
            <div className="flex items-center gap-2">
              <Badge tone={f.signed ? 'green' : 'amber'}>{f.signed ? tr('Vertrag aktiv') : tr('Noch kein Subunternehmer-Vertrag')}</Badge>
              {f.signed
                ? <><Btn tone="ghost" data-testid={`partner-renego-${f.id}`} onClick={() => setNego(f.id)}>{tr('Neu verhandeln')}</Btn><Btn tone="ghost" data-testid={`partner-cancel-${f.id}`} onClick={() => confirmThen({ title: `${tr('Rahmenvertrag kündigen?')} ${f.name}`, okLabel: tr('Kündigen'), danger: true }, () => { const r = cancel(f.id); notify(r.message, r.ok); })}>{tr('Kündigen')}</Btn></>
                : <Btn tone="primary" data-testid={`partner-sign-${f.id}`} onClick={() => setNego(f.id)}>{tr('Verhandeln')}</Btn>}
            </div>
          </div>
        ))}
      </div>
      {nego && <NegotiateModal firmId={nego} onClose={() => setNego(null)} />}
    </Card>
  );
}
