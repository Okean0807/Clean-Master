import { trN } from '../i18n';
import { useState } from 'react';
import RepCard from './RepCard';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n';
import type { GameData } from '../types/state';
import { MKT, MKT_ORDER, MKT_MAX_ACTIVE, brandLabel, type MktId } from '../data/marketing';
import { SPECS, SPEC_ORDER } from '../data/specializations';
import { brandOf, mktOf, statOf, mktRoi, mktLocked, mktNeed, canLaunch, targetName, wrapCandidates } from '../engine/marketing';
import { notify } from '../store/notify';
import { useSettingsStore } from '../store/useSettingsStore';
import { confirmThen } from './ConfirmModal';
import { Badge, Bar, Btn, Card, eur } from './ui';
import { AppSelect } from './AppSelect';

/** v1.57: Büro → Verwaltung → Marketing & Marke – Kampagnen mit Budget, Laufzeit und messbarem ROI; Markenbekanntheit 0–100 %. */
export default function MarketingView() {
  const s = useGameStore(); const guidance = useSettingsStore((x) => x.guidance); const g = { ...(s as unknown as GameData), guidance }; const t = useT(); const m = mktOf(g); const brand = Math.round(brandOf(g));
  const [pick, setPick] = useState<Partial<Record<MktId, string>>>({});
  const opts = (id: MktId): { v: string; l: string }[] => {
    const d = MKT[id];
    if (d.target === 'DISTRICT') return (g.setup?.districts ?? []).map((x) => ({ v: x.id, l: x.name }));
    if (d.target === 'SPEC') return SPEC_ORDER.map((x) => ({ v: x, l: `${SPECS[x].icon} ${t(SPECS[x].label)}` }));
    if (d.target === 'VEHICLE') return wrapCandidates(g).map((v) => ({ v: v.id, l: `${v.modelName}${v.plate ? ` · ${v.plate}` : ''}` }));
    return [];
  };
  const go = (id: MktId) => {
    const d = MKT[id]; const o = opts(id); const target = d.target === 'NONE' ? undefined : (pick[id] && o.some((x) => x.v === pick[id]) ? pick[id] : o[0]?.v);
    confirmThen({ title: `${d.icon} ${t(d.label)}${target ? ` – ${targetName(g, id, target)}` : ''}`, cost: d.kind === 'MONTHLY' ? `${eur(d.cost)}/${t('Monat')}` : eur(d.cost), okLabel: t('Starten'),
      lines: [t(d.teaser), d.days ? `${t('Laufzeit')}: ${trN(d.days, 'Tage')}` : d.kind === 'MONTHLY' ? t('Monatlich kündbar.') : t('Einmalig, dauerhafte Wirkung.')], effects: [d.leadsPerWeek ? `≈ ${d.leadsPerWeek.toString().replace('.', ',')} ${t('Anfragen/Woche')}` : '', d.bid ? `+${Math.round(d.bid * 100)} % ${t('Zuschlag-Chance')}` : '', `+${d.brand} ${t('Marke')}`].filter(Boolean) },
      () => { const r = s.launchCampaign(id, target); notify(r.message, r.ok); });
  };
  const tot = MKT_ORDER.reduce((a, id) => { const x = statOf(m, id); return { leads: a.leads + x.leads, won: a.won + x.won, revenue: a.revenue + x.revenue, spent: a.spent + x.spent }; }, { leads: 0, won: 0, revenue: 0, spent: 0 });
  return (
    <div className="space-y-3" data-testid="mkt-view">
      <RepCard />
      <Card title={`📣 ${t('Marketing & Marke')}`} subtitle={t('Kampagnen mit festem Budget und messbarem Ergebnis. Die Marke wächst mit jeder Aktion und klingt ohne Pflege langsam ab.')}>
        <Bar value={brand} tone={brand >= 60 ? 'emerald' : brand >= 25 ? 'amber' : 'slate'} label={`${t('Markenbekanntheit')}: ${t(brandLabel(brand))}`} right={<span data-testid="mkt-brand">{brand} %</span>} />
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs" data-testid="mkt-total">
          <Badge tone="slate" title={t('Anfragen durch Kampagnen')}>{t('Anfragen')} {tot.leads}</Badge><Badge tone="green" title={t('Daraus gewonnene Verträge')}>{t('Zuschläge')} {tot.won}</Badge>
          <Badge tone="sky">{t('Umsatz')} {eur(tot.revenue)}</Badge><Badge tone="amber">{t('Ausgaben')} {eur(tot.spent)}</Badge>
          <Badge tone="slate">{m.active.length}/{MKT_MAX_ACTIVE} {t('aktiv')}</Badge>
        </div>
      </Card>
      {m.active.length > 0 && (
        <Card title={`▶ ${t('Laufende Kampagnen')}`}>
          <ul className="space-y-1.5" data-testid="mkt-active">{m.active.map((c) => { const d = MKT[c.def]; return (
            <li key={c.id} className="subcard flex flex-wrap items-center gap-2 p-2 text-xs" data-testid={`mkt-run-${c.def}`}>
              <span className="min-w-[9rem] flex-1 break-words"><b>{d.icon} {t(d.label)}</b>{c.target ? ` · ${targetName(g, c.def, c.target)}` : ''}<span className="block text-slate-400">{c.endDay ? `${t('endet')} ${t('Tag')} ${c.endDay}` : t('Abo – monatlich kündbar')} · {eur(c.spent)} {t('bisher')}</span></span>
              <Btn size="sm" tone="ghost" data-testid={`mkt-stop-${c.def}`} onClick={() => confirmThen({ title: `${t('Beenden')}: ${t(d.label)}`, danger: true, okLabel: t('Beenden'), lines: [t('Bereits gezahltes Budget wird nicht erstattet.')] }, () => { const r = s.stopCampaign(c.id); notify(r.message, r.ok); })}>{t('Beenden')}</Btn>
            </li>); })}</ul>
        </Card>)}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="mkt-grid">
        {MKT_ORDER.map((id) => {
          const d = MKT[id]; const st = statOf(m, id); const roi = mktRoi(st); const lock = mktLocked(g, id); const need = lock ? null : mktNeed(g, id); const err = lock ? null : canLaunch(g, id, d.target === 'NONE' ? undefined : (pick[id] ?? opts(id)[0]?.v)); const o = opts(id);
          const running = m.active.some((c) => c.def === id) && d.kind === 'MONTHLY' || (id === 'SIEGEL' && !!m.siegel);
          return (
            <div key={id} className="subcard p-2.5" data-testid={`mkt-${id}`}>
              <div className="flex items-start gap-2"><span className="text-2xl" aria-hidden>{d.icon}</span><div className="min-w-0 flex-1"><b className="block break-words text-sm leading-tight">{t(d.label)}</b><span className="block break-words text-[0.6875rem] text-slate-400">{t(d.teaser)}</span></div></div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs"><Badge tone="amber">{d.kind === 'MONTHLY' ? `${eur(d.cost)}/${t('Monat')}` : d.kind === 'PER_VEHICLE' ? `${eur(d.cost)} / ${t('Fahrzeug')}` : eur(d.cost)}</Badge>{d.days > 0 && <Badge tone="slate">{trN(d.days, 'Tage')}</Badge>}{d.leadsPerWeek > 0 && <Badge tone="sky">≈ {String(d.leadsPerWeek).replace('.', ',')} {t('Anfragen/Woche')}</Badge>}{d.bid > 0 && <Badge tone="green">+{Math.round(d.bid * 100)} % {t('Zuschlag')}</Badge>}</div>
              {(st.spent > 0 || st.leads > 0) && <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs" data-testid={`mkt-roi-${id}`}><Badge tone="slate">{t('Anfragen')} {st.leads}</Badge><Badge tone="green">{t('Zuschläge')} {st.won}</Badge><Badge tone="sky">{t('Umsatz')} {eur(st.revenue)}</Badge><Badge tone={roi === null ? 'slate' : roi >= 0 ? 'green' : 'red'} title={t('ROI = (Umsatz − Ausgaben) ÷ Ausgaben')}>ROI {roi === null ? '–' : `${roi} %`}</Badge></div>}
              {o.length > 1 && !running && !lock && <AppSelect aria-label={t(d.label)} data-testid={`mkt-target-${id}`} value={pick[id] ?? o[0]?.v} onChange={(e) => setPick({ ...pick, [id]: e.target.value })} className="mt-1.5 min-h-[40px] w-full rounded-lg bg-slate-800 px-2 text-sm ring-1 ring-slate-700">{o.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</AppSelect>}
              {lock ? <p className="mt-1.5 text-xs text-amber-200" data-testid={`mkt-lock-${id}`}>🔒 {t(lock)}</p> : need ? <p className="mt-1.5 text-xs text-amber-200">ℹ {t(need)}</p> : null}
              {!lock && <div className="mt-2 flex flex-wrap items-center gap-2"><Btn size="sm" data-testid={`mkt-go-${id}`} disabled={!!err} onClick={() => go(id)}>{running ? `✓ ${t('Aktiv')}` : t('Starten')}</Btn>{err && !running && !need && <span className="text-[0.6875rem] text-slate-400">{t(err)}</span>}</div>}
            </div>);
        })}
      </div>
    </div>
  );
}
