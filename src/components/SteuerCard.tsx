import { trN } from '../i18n';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { TAX, canReturnToKU, isKU, limitStatus, taxOf } from '../engine/tax';
import type { GameData } from '../types/state';
import { Badge, Bar, Btn, Card, eur } from './ui';

/** Steuerstatus: Kleinunternehmer (§ 19 UStG) oder Regelbesteuerung, Umsatzgrenzen, Wechsel (v1.11). */
export default function SteuerCard({ compact = false }: { compact?: boolean }) {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const [ask, setAsk] = useState(false);
  const ku = isKU(s); const L = limitStatus(s); const t = taxOf(s); const back = canReturnToKU(s);
  const tone = L.level === 'UEBER' ? 'red' : L.level === 'WARN' ? 'amber' : 'sky';
  const go = (to: 'KLEINUNTERNEHMER' | 'REGELBESTEUERUNG') => { const r = s.switchTax(to); useUiStore.getState().flash(r.message, r.ok ? 'green' : 'amber'); setAsk(false); };
  return (
    <Card title="🧾 Steuerstatus" subtitle={ku ? 'Kleinunternehmer (§ 19 UStG)' : 'Regelbesteuerung (19 % USt)'} tone={tone} className="" >
      <div data-testid="tax-card" className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={ku ? 'sky' : 'green'}>{ku ? 'Keine USt auf Rechnungen' : 'USt ausgewiesen · Vorsteuer wird erstattet'}</Badge>
          {t.lastYear !== null && <Badge tone={t.lastYear > TAX.limitPrev ? 'amber' : 'slate'}>Vorjahr {eur(t.lastYear)}</Badge>}
        </div>
        {ku && <Bar value={Math.min(100, L.pctCur * 100)} tone={L.level === 'UEBER' ? 'rose' : L.level === 'WARN' ? 'amber' : 'sky'} label={`Jahresumsatz ${eur(L.used)} von ${eur(TAX.limitCur)}`} right={`noch ${eur(L.remainingCur)}`} />}
        <p className={`text-xs ${L.level === 'OK' ? 'text-slate-300' : L.level === 'WARN' ? 'text-amber-300' : 'text-rose-300'}`}>{L.text}</p>
        {!compact && <ul className="list-disc space-y-0.5 pl-5 text-xs text-slate-400">
          <li>Grenzen: Vorjahr ≤ {eur(TAX.limitPrev)} und laufendes Jahr ≤ {eur(TAX.limitCur)} (netto). Steuerjahr endet in {trN(L.daysToYearEnd, 'Tagen')}.</li>
          <li>{ku ? 'Privatkunden mögen den Preis ohne USt; Firmenkunden können keine Vorsteuer ziehen. Du selbst bekommst keine Vorsteuer aus Einkäufen zurück.' : 'Firmenkunden ziehen die USt ab (leichter Vorteil); Privatkunden sehen den Bruttopreis. Vorsteuer aus Chemie, Geräten, Kraftstoff & Leasing mindert deine Zahllast.'}</li>
          {t.forcedNote && <li className="text-amber-300">{t.forcedNote}</li>}
        </ul>}
        {ku && <div>{!ask ? <Btn size="sm" tone="ghost" onClick={() => setAsk(true)}>Freiwillig zur Regelbesteuerung wechseln</Btn> : <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/70 p-2 text-xs"><span>Bereits gestellte Rechnungen bleiben unverändert. Zurück zum Kleinunternehmer nur bei Vorjahr ≤ {eur(TAX.limitPrev)}. Wirklich wechseln?</span><Btn size="sm" onClick={() => go('REGELBESTEUERUNG')}>Ja, wechseln</Btn><Btn size="sm" tone="ghost" onClick={() => setAsk(false)}>Abbrechen</Btn></div>}</div>}
        {!ku && <div>{!ask ? <Btn size="sm" tone="ghost" disabled={!back.ok} title={back.reason} onClick={() => setAsk(true)}>Zurück zum Kleinunternehmer</Btn> : <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/70 p-2 text-xs"><span>Wirklich zurück? Danach kein Vorsteuerabzug mehr.</span><Btn size="sm" onClick={() => go('KLEINUNTERNEHMER')}>Ja, zurück</Btn><Btn size="sm" tone="ghost" onClick={() => setAsk(false)}>Abbrechen</Btn></div>}{!back.ok && <span className="ml-2 text-[11px] text-slate-500">{back.reason}</span>}</div>}
      </div>
    </Card>
  );
}
