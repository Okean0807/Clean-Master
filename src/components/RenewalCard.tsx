import { trN } from '../i18n';
import { useState } from 'react';
import { nf } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/stage';
import { PUBLIC, publicCheck } from '../engine/tenderRenewal';
import { RENEW, baseRateOf, daysLeft, optionsOf, renewalOdds, renewalOf, renewalQuote, type Renewal } from '../engine/renewals';
import { OPTION_IDS, SERVICE_OPTIONS, type ServiceOptionId } from '../engine/serviceOptions';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { Badge, Btn, eur } from './ui';
import { AppSelect } from './AppSelect';

function Negotiation({ c, ren, setMsg }: { c: ActiveContract; ren: Renewal; setMsg: (m: { ok: boolean; text: string }) => void }) {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const [rate, setRate] = useState(ren.baseRate);
  const [term, setTerm] = useState<number>(ren.termDays);
  const [opts, setOpts] = useState<string[]>(ren.options);
  const [indexPct, setIndex] = useState<number>(PUBLIC.indexExpect);
  const [proof, setProof] = useState(true);
  const cnt = { baseRate: rate, termDays: term, options: opts, ...(ren.pub ? { indexPct, proof } : {}) };
  const chk = ren.pub ? publicCheck(s, c, opts) : null;
  const qc = renewalQuote(s, c, { baseRate: ren.baseRate, termDays: ren.termDays, options: ren.options });
  const qk = renewalQuote(s, c, cnt); const odds = renewalOdds(s, c, ren, cnt);
  const changed = rate !== ren.baseRate || term !== ren.termDays || opts.join() !== ren.options.join() || (!!ren.pub && (indexPct !== PUBLIC.indexExpect || !proof));
  const send = (a: 'ACCEPT' | 'COUNTER' | 'DECLINE') => { const r = s.answerRenewal(ren.id, a, a === 'COUNTER' ? cnt : undefined); setMsg({ ok: r.ok, text: r.message }); };
  return (
    <div className="mt-2 space-y-2 rounded-lg border border-sky-800 bg-sky-950/30 p-2.5 text-sm" aria-label="Vertragsverlängerung">
      <div className="flex flex-wrap items-center justify-between gap-1"><b>{ren.pub ? '🏛 Öffentliche Neuausschreibung' : '📄 Verlängerung'} bis Tag {ren.expiresDay + 1}</b><Badge tone={ren.expiresDay - s.day <= 2 ? 'red' : 'amber'}>noch {Math.max(0, ren.expiresDay - s.day)} T</Badge></div>
      <div className="text-xs text-slate-300">{ren.reason}</div>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><div><div className="text-slate-400">Bisher</div>{nf(ren.oldBase, 2)} €/h</div><div><div className="text-slate-400">Kunde bietet</div><b>{nf(ren.baseRate, 2)} €/h</b></div><div><div className="text-slate-400">Laufzeit</div>{trN(ren.termDays, 'Tage')}</div><div><div className="text-slate-400">Marge (Kundenkond.)</div><span className={qc.margin < 0 ? 'text-rose-300' : 'text-emerald-300'}>{eur(qc.margin)} ({qc.marginPct} %)</span></div></div>
      <div className="flex flex-wrap gap-2"><Btn size="sm" onClick={() => send('ACCEPT')}>✓ Annehmen</Btn><Btn size="sm" tone="ghost" onClick={() => send('DECLINE')}>Auslaufen lassen</Btn></div>
      <div className="rounded-lg bg-slate-900/70 p-2">
        <div className="mb-1 text-xs font-semibold text-slate-200">🤝 Gegenangebot</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs text-slate-300">Stundensatz netto (Basis): <b>{nf(rate, 2)} €</b><input aria-label="Stundensatz Gegenangebot" type="range" className="w-full" min={Math.round(ren.oldBase * 80) / 100} max={Math.round(ren.oldBase * 130) / 100} step={0.25} value={rate} onChange={(e) => setRate(+e.target.value)} /></label>
          <label className="text-xs text-slate-300">Laufzeit<AppSelect aria-label="Laufzeit" className="field mt-0.5" value={term} onChange={(e) => setTerm(+e.target.value)}>{[RENEW.minTerm, 60, 90, 120, RENEW.maxTerm, ...(ren.pub ? [270, PUBLIC.termMax] : [])].map((d) => <option key={d} value={d}>{trN(d, 'Tage')}</option>)}</AppSelect></label>
        </div>
        {chk && <div className="mt-2 space-y-1 rounded-lg bg-slate-950/60 p-2 text-xs" data-testid="pub-check">
          <div className="font-semibold text-slate-200">🏛 Vergabe-Check</div>
          <div className="flex flex-wrap gap-1.5">
            {chk.certs.length === 0 ? <Badge tone="green">Keine Zertifikate gefordert</Badge> : chk.certs.map((x) => <Badge key={x.cert} tone={x.have ? 'green' : 'red'}>{x.have ? '✓' : '✗'} {x.label}</Badge>)}
            <Badge tone={chk.tariff.ok ? 'green' : 'red'} title={`Mindestlohn laut Tarif ${nf(chk.tariff.min, 2)} €/h`}>{chk.tariff.ok ? '✓' : '✗'} Tariftreue ({nf(chk.tariff.wage, 2)}/{nf(chk.tariff.min, 2)} €)</Badge>
            {chk.eco.needed && <Badge tone={chk.eco.ok ? 'green' : 'red'}>{chk.eco.ok ? '✓' : '✗'} Eco-Pflicht</Badge>}
            <Badge tone={chk.sla ? 'green' : 'slate'}>{chk.sla ? '✓' : '○'} SLA (Rufbereitschaft)</Badge>
          </div>
          {chk.rivals.length > 0 && <div className="text-slate-400">Mitbieter: {chk.rivals.map((r) => `${r.name} ${nf(r.rate, 2)} €/h`).join(' · ')}</div>}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-slate-300">Indexierung: <b>{indexPct} % / Jahr</b> <span className="text-slate-500">(Kunde erwartet ≤ {PUBLIC.indexExpect} %)</span><input aria-label="Indexierung" type="range" className="w-full" min={0} max={PUBLIC.indexMax} step={1} value={indexPct} onChange={(e) => setIndex(+e.target.value)} /></label>
            <label className="flex items-start gap-1.5 text-slate-300"><input type="checkbox" className="mt-0.5" checked={proof} onChange={(e) => setProof(e.target.checked)} />Nachweise einreichen (Zertifikate, Tarifbestätigung)</label>
          </div>
          <div className="text-slate-500">Tipp: „Rufbereitschaft“ (SLA) und Eco-Chemie unten zählen bei der Vergabestelle.</div>
        </div>}
        {(stage >= 3 || (ren.pub && stage >= 2)) && <div className="mt-1.5 grid gap-1 sm:grid-cols-2">{OPTION_IDS.map((id) => <label key={id} className="flex items-start gap-1.5 text-xs text-slate-300" title={SERVICE_OPTIONS[id].desc}><input type="checkbox" className="mt-0.5" checked={opts.includes(id)} onChange={(e) => setOpts(e.target.checked ? [...opts, id] : opts.filter((x) => x !== id))} />{SERVICE_OPTIONS[id].icon} {SERVICE_OPTIONS[id].label}</label>)}</div>}
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><div><div className="text-slate-400">Netto/Einsatz</div>{eur(qk.revenueNet)}</div><div><div className="text-slate-400">Brutto</div>{eur(qk.gross)}</div><div><div className="text-slate-400">Neue Marge</div><b className={qk.margin < 0 ? 'text-rose-300' : 'text-emerald-300'}>{eur(qk.margin)} ({qk.marginPct} %)</b></div><div><div className="text-slate-400">Zustimmung</div><b className={odds.p >= 0.6 ? 'text-emerald-300' : odds.p >= 0.35 ? 'text-amber-300' : 'text-rose-300'}>{Math.round(odds.p * 100)} %</b></div></div>
        <div className="mt-1 text-[0.6875rem] text-slate-500">{odds.parts.map((x) => `${x.label} ${x.value > 0 ? '+' : ''}${x.value}`).join(' · ')}</div>
        <div className="mt-2"><Btn size="sm" disabled={!changed} onClick={() => send('COUNTER')}>Gegenangebot senden</Btn>{!changed && <span className="ml-2 text-xs text-slate-500">Ändere Preis, Laufzeit oder Leistungen.</span>}</div>
      </div>
    </div>
  );
}

export default function RenewalCard({ c }: { c: ActiveContract }) {
  const s = useGameStore() as unknown as GameData;
  const ren = renewalOf(s, c.id); const left = daysLeft(s, c);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div>
      <div className="mt-2 flex flex-wrap items-center gap-1 text-xs"><Badge tone={c.ending ? 'slate' : left <= RENEW.leadDays ? 'amber' : 'sky'}>{c.ending ? `📄 läuft aus: Tag ${(c.endDay ?? 0) + 1}` : c.endDay === undefined ? '📄 laufend' : `📄 Vertrag bis Tag ${(c.endDay ?? 0) + 1} (noch ${Math.max(0, left)} T)`}</Badge><Badge title="Basis-Stundensatz ohne Paket/Optionen">{nf(baseRateOf(c), 2)} €/h</Badge>{optionsOf(c).length > 0 && <Badge tone="violet">{optionsOf(c).length} Option(en)</Badge>}</div>
      {ren && !c.ending && <Negotiation key={ren.id} c={c} ren={ren} setMsg={setMsg} />}
      {msg && <div role="status" className={`mt-2 rounded-lg p-2 text-xs ${msg.ok ? 'bg-emerald-950/40 text-emerald-200' : 'bg-amber-950/40 text-amber-200'}`}>{msg.text}</div>}
    </div>
  );
}
