import { trN } from '../i18n';
import { Avatar } from './Visuals';
import { useGameStore } from '../store/useGameStore';
import type { GameData } from '../types/state';
import { Badge, Bar, Btn, Card, Empty, pct, eur } from './ui';
import Tip from './Tip';
import { LANGS, loadLang, useLang, useT, nf } from '../i18n';
import { useSettingsStore } from '../store/useSettingsStore';
import { repBiz, repPrivate, starsOf } from '../engine/reputation2';
import { BACK_INFO, backRoles, backofficeLines, type BackRole } from '../engine/backoffice';
import { LEGAL, legalOf, schemeScores, subContracts } from '../engine/legal';
import { BRANCH, CITIES, branchPreview, branchesTotals, cityOf, germanyOf, openCheck, type CityId } from '../engine/branches';
import { OFFICE_STAFF_CANDIDATES } from '../data/catalog';
import { notify } from '../store/notify';

const say = (r: { ok: boolean; message?: string }) => notify(r.message ?? (r.ok ? 'OK' : '–'), r.ok);

/** Zwei getrennte Rufwerte: Privatkunden (★) und Gewerbe/Hausverwaltungen (Zuverlässigkeit %). */
export function RepPair({ s }: { s: GameData }) {
  const t = useT(); const p = repPrivate(s), b = repBiz(s);
  return (
    <div className="space-y-1.5" data-testid="rep-pair">
      <div>
        <div className="flex items-baseline justify-between text-sm"><Tip title={t('Privatkunden')} text={t('Sterne (1–5): Mundpropaganda und Privatanfragen. Steigt mit guter Qualität bei Privatkunden, sinkt bei Beschwerden und Ausfällen.')}><span>👪 {t('Privat')}</span></Tip><b data-testid="rep-priv">★ {nf(starsOf(p), 1)}</b></div>
        <Bar value={p} tone={pct(p, 70, 40)} />
      </div>
      <div>
        <div className="flex items-baseline justify-between text-sm"><Tip title={t('Gewerbe & Hausverwaltungen')} text={t('Zuverlässigkeit in Prozent: zählt bei B2B-Angeboten und Ausschreibungen. Sinkt bei ausgefallenen Einsätzen, durchgefallener 🔦-Kontrolle und Bußgeldern von Behörden.')}><span>🏢 {t('Gewerbe')}</span></Tip><b data-testid="rep-biz">{Math.round(b)} %</b></div>
        <Bar value={b} tone={pct(b, 70, 40)} />
      </div>
    </div>
  );
}

/** Büropersonal (Disposition / Buchhaltung / Vertrieb) mit Wirkung und Monatsgehalt. */
export function BackofficeCard() {
  const t = useT(); const s = useGameStore((x) => x as GameData); const hire = useGameStore((x) => x.hireOffice); const dismiss = useGameStore((x) => x.dismissOffice);
  const pc = !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC'); const roles = backRoles(s); const staff = s.officeStaff ?? []; const monthly = staff.reduce((a, o) => a + o.monthlySalaryGross, 0);
  return (
    <Card title={`🗂 ${t('Backoffice')}`} subtitle={t('Disposition, Buchhaltung und Vertrieb – Gehälter stehen in der Monats-GuV.')} right={<Badge tone="slate">{eur(monthly)}/{t('Monat')}</Badge>}>
      {!pc && <p className="mb-2 text-xs text-amber-300" data-testid="back-nopc">🖥 {t('Büro-PC fehlt (Stadtplan → Standort-Module → Besprechungsraum & Büro-PC ausbauen).')}</p>}
      <div className="grid gap-2 sm:grid-cols-3" data-testid="backoffice">
        {(Object.keys(BACK_INFO) as BackRole[]).map((r) => {
          const info = BACK_INFO[r]; const mine = staff.filter((o) => o.role === r); const cands = OFFICE_STAFF_CANDIDATES.filter((c) => c.role === r && !staff.some((o) => o.id === c.id));
          return (
            <div key={r} className="subcard space-y-1.5 text-sm" data-testid={`back-${r}`}>
              <div className="flex items-center justify-between"><b>{info.icon} {t(info.label)}</b><Badge tone={roles[r] ? 'green' : 'slate'}>{roles[r] ? t('aktiv') : t('leer')}</Badge></div>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate-300">{backofficeLines(s, r).map((l) => <li key={l}>{t(l)}</li>)}</ul>
              {mine.map((o) => <div key={o.id} className="flex items-center justify-between text-xs"><span className="flex items-center gap-1.5"><Avatar name={o.name.replace(/\s*\(.*\)/, '')} seed={o.id} age={34} neutral outfit={r === 'DISPOSITION' ? 'HEADSET' : 'SHIRT'} personRole={r === 'DISPOSITION' ? 'DISPATCH' : r === 'BUCHHALTUNG' ? 'ACCOUNTING' : 'SALES'} size={30} />{o.name} · {eur(o.monthlySalaryGross)}</span><Btn size="sm" tone="ghost" onClick={() => dismiss(o.id)}>{t('Entlassen')}</Btn></div>)}
              {cands[0] && <Btn size="sm" disabled={!pc} title={pc ? undefined : t('Büro-PC fehlt (Stadtplan → Standort-Module → Besprechungsraum & Büro-PC ausbauen).')} onClick={() => say(hire(cands[0].id))} data-testid={`hire-${r}`}>{t('Einstellen')}: {cands[0].name} ({eur(cands[0].monthlySalaryGross)})</Btn>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** § 35a-Hinweis, Kundenschutz-Klausel (Direktangebote) und Scheinselbstständigkeit. */
export function LegalCard() {
  const t = useT(); const s = useGameStore((x) => x as GameData); const answer = useGameStore((x) => x.answerDirect);
  const L = legalOf(s); const subs = subContracts(s); const scores = schemeScores(s);
  const priv = s.invoices.filter((i) => i.s35a).length;
  if (!L.offers.length && !scores.length && !subs.length && !priv && !L.fines) return null;
  return (
    <Card title={`⚖️ ${t('Recht & Steuern')}`} subtitle={t('Kundenschutzklausel, Scheinselbstständigkeit und § 35a EStG.')} tone={L.offers.length ? 'amber' : undefined}>
      <div className="space-y-2 text-sm" data-testid="legal-card">
        {L.offers.map((o) => (
          <div key={o.id} className="subcard space-y-1" data-testid={`direct-${o.id}`}>
            <b>📨 {t('Direktangebot von {client}', { client: o.clientName })}</b>
            <p className="text-xs text-slate-300">{t('Als Subunternehmer eines Konzerns gilt die Kundenschutzklausel: Wer den Endkunden direkt übernimmt, zahlt {fine} € Vertragsstrafe und verliert {rep} Punkte Gewerbe-Zuverlässigkeit.', { fine: LEGAL.clausePenalty, rep: LEGAL.clauseRepBiz })}</p>
            <div className="flex gap-2"><Btn size="sm" tone="danger" onClick={() => say(answer(o.id, true))}>{t('Annehmen (Strafe)')}</Btn><Btn size="sm" onClick={() => say(answer(o.id, false))}>{t('Ablehnen (Treue)')}</Btn></div>
          </div>
        ))}
        {scores.map((x) => {
          const name = x.partnerId; const tone = x.score >= LEGAL.schein.auditAt * 0.8 ? 'red' : x.score >= LEGAL.schein.warnAt ? 'amber' : 'green';
          return <div key={x.partnerId} className="subcard" data-testid={`schein-${x.partnerId}`}><div className="flex items-center justify-between"><span>🧾 <Tip title="Scheinselbstständigkeit" text={t('Zu viele Aufträge an denselben kleinen Subunternehmer: Die Rentenversicherung kann ihn als Scheinselbstständigen einstufen (Nachzahlung + Bußgeld).')}><span>{t('Scheinselbstständigkeit')}</span></Tip>: {name} · {trN(x.contracts, 'Aufträge')} ({Math.round(x.share * 100)} %)</span><Badge tone={tone}>{x.score}/{LEGAL.schein.auditAt}</Badge></div><Bar value={Math.min(100, (x.score / LEGAL.schein.auditAt) * 100)} tone={tone === 'red' ? 'rose' : tone === 'amber' ? 'amber' : 'emerald'} /></div>;
        })}
        {!!priv && <p className="text-xs text-slate-400">🧾 {t('{n} offene Privatrechnungen mit Aufteilung in Arbeits- und Materialkosten (§ 35a EStG).', { n: priv })}</p>}
        {!!subs.length && <p className="text-xs text-slate-400">🏭 {t('Konzern-Subaufträge: {n}', { n: subs.length })}</p>}
        {!!L.fines && <p className="text-xs text-rose-300">{t('Bisher gezahlt: {x} €', { x: Math.round(L.fines) })}</p>}
      </div>
    </Card>
  );
}

/** Stadtplan-Seite: Deutschland-Übersicht, Filialen, Städtewechsel. */
export function GermanyPanel({ children }: { children: React.ReactNode }) {
  const t = useT(); const s = useGameStore((x) => x as GameData);
  const setCity = useGameStore((x) => x.setActiveCity);
  const g = germanyOf(s); const tot = branchesTotals(s); const home = s.setup?.cityName ?? t('Heimatstadt');
  const view = g.active === 'HOME' ? 'map' : 'branch'; const activeBranch = g.branches.find((b) => b.cityId === g.active);
  const [overview, setOverview] = useState(false);
  if (s.boss) return <>{children}</>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5" data-testid="city-switch" role="group" aria-label={t('Stadt wählen')}>
        <Btn size="sm" tone={!overview ? 'primary' : 'ghost'} onClick={() => setOverview(false)} data-testid="plan-mode-map">🗺 {t('Stadtplan')}</Btn>
        <Btn size="sm" tone={overview ? 'primary' : 'ghost'} onClick={() => setOverview(true)} data-testid="plan-mode-de">🇩🇪 {t('Deutschland-Übersicht')}</Btn>
        <span className="mx-1 text-slate-600">|</span>
        <Btn size="sm" tone={g.active === 'HOME' ? 'primary' : 'ghost'} onClick={() => { setCity('HOME'); setOverview(false); }} data-testid="city-HOME">🏠 {home}</Btn>
        {g.branches.map((b) => <Btn key={b.id} size="sm" tone={g.active === b.cityId ? 'primary' : 'ghost'} onClick={() => { setCity(b.cityId); setOverview(false); }} data-testid={`city-${b.cityId}`}>🏙 {cityOf(b.cityId)?.name}</Btn>)}
      </div>
      {overview ? <Overview home={home} /> : view === 'map' ? <>{children}</> : activeBranch ? <BranchCard id={activeBranch.id} /> : <>{children}</>}
      <div className="text-[0.6875rem] text-slate-500">{t('Modus')}: {g.mode === 'DEUTSCHLAND' ? t('Ganz Deutschland') : t('Stadt')}{tot.count ? ` · ${trN(tot.count, 'Filialen')} · ${eur(tot.profit)}/${t('Monat')}` : ''}</div>
    </div>
  );
}
import { useState } from 'react';

function Overview({ home }: { home: string }) {
  const t = useT(); const s = useGameStore((x) => x as GameData); const g = germanyOf(s); const open = useGameStore((x) => x.openBranch); const setMode = useGameStore((x) => x.setGermanyMode); const setCity = useGameStore((x) => x.setActiveCity);
  const homeRev = (s.lastReport?.lines ?? []).filter((l) => l.amount > 0).reduce((a, l) => a + l.amount, 0); const homeProfit = s.lastReport?.profit ?? 0;
  return (
    <div className="space-y-3" data-testid="de-overview">
      <Card title={`🇩🇪 ${t('Deutschland-Übersicht')}`} subtitle={t('Heimatstadt mit allen Verträgen, dazu Filialen – vereinfachtes Modell (Nachfrage, Kapazität, Kosten), kein zweites Vollspiel.')} right={<Btn size="sm" tone="ghost" onClick={() => setMode(g.mode === 'DEUTSCHLAND' ? 'STADT' : 'DEUTSCHLAND')} data-testid="mode-toggle">{g.mode === 'DEUTSCHLAND' ? t('Zu „Stadt“ wechseln') : t('Zu „Ganz Deutschland“')}</Btn>}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div className="subcard text-sm" data-testid="ov-home"><b>🏠 {home}</b><div className="text-xs text-slate-400">{t('Hauptstandort')} · {trN(s.contracts.length, 'Verträge')} · {trN(s.employees.length, 'Personen')}</div><div className="mt-1 text-xs">{t('Umsatz Vormonat')}: {eur(homeRev)} · {t('Ergebnis')}: <span className={homeProfit < 0 ? 'text-rose-400' : 'text-emerald-400'}>{eur(homeProfit)}</span></div><Btn size="sm" className="mt-1" onClick={() => setCity('HOME')}>{t('Öffnen')}</Btn></div>
          {g.branches.map((b) => { const p = branchPreview(s, b); return <div key={b.id} className="subcard text-sm" data-testid={`ov-${b.cityId}`}><b>🏙 {cityOf(b.cityId)?.name}</b><div className="text-xs text-slate-400">{trN(b.staff, 'Kräfte')} · {trN(b.months, 'Monate')}</div><div className="mt-1 text-xs">{t('Umsatz')}: {eur(b.months ? b.lastRevenue : p.revenue)} · {t('Auslastung')}: {b.months ? b.utilization : p.utilization} %</div><Bar value={b.months ? b.utilization : p.utilization} tone={pct(b.utilization, 60, 40)} /><Btn size="sm" className="mt-1" onClick={() => setCity(b.cityId)}>{t('Öffnen')}</Btn></div>; })}
        </div>
      </Card>
      <Card title={`➕ ${t('Neue Filiale')}`} subtitle={t('Gründung {c} € + Reserve; Leitung und 2 Kräfte, Anlaufmonate mit weniger Nachfrage.', { c: BRANCH.setup })}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CITIES.map((c) => { const chk = openCheck(s, c.id as CityId); const have = g.branches.some((b) => b.cityId === c.id); return (
            <div key={c.id} className="subcard space-y-1 text-sm" data-testid={`open-${c.id}`}><div className="flex items-center justify-between"><b>{c.name}</b>{have ? <Badge tone="green">{t('eröffnet')}</Badge> : null}</div><p className="text-xs text-slate-400">{c.blurb}</p><p className="text-xs">{t('Miete')} {eur(c.rent)} · {t('Markt')} ×{c.market} · {t('Preise')} ×{c.price}</p>{!have && (chk.ok ? <Btn size="sm" onClick={() => say(open(c.id as CityId))} data-testid={`open-btn-${c.id}`}>{t('Eröffnen')} ({eur(chk.cost)})</Btn> : <p className="text-xs text-amber-300">🔒 {t(chk.reason ?? '')}</p>)}</div>); })}
        </div>
      </Card>
    </div>
  );
}

function BranchCard({ id }: { id: string }) {
  const t = useT(); const s = useGameStore((x) => x as GameData); const hire = useGameStore((x) => x.hireBranchStaff); const close = useGameStore((x) => x.closeBranch);
  const b = germanyOf(s).branches.find((x) => x.id === id); if (!b) return <Empty>{t('Filiale nicht gefunden.')}</Empty>;
  const city = cityOf(b.cityId)!; const p = branchPreview(s, b);
  return (
    <Card title={`🏙 ${t('Filiale')} ${city.name}`} subtitle={city.blurb} right={<Badge tone={p.profit >= 0 ? 'green' : 'amber'}>{eur(p.profit)} / {t('Monat')}</Badge>}>
      <div className="space-y-2 text-sm" data-testid="branch-card" data-city={b.cityId}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="subcard">{t('Umsatz')}<b className="block">{eur(p.revenue)}</b></div><div className="subcard">{t('Kosten')}<b className="block">{eur(p.cost)}</b></div><div className="subcard">{t('Auslastung')}<b className="block">{p.utilization} %</b></div><div className="subcard">{t('Kräfte')}<b className="block">{b.staff} / {BRANCH.maxStaff}</b></div></div>
        <Bar value={p.utilization} tone={pct(p.utilization, 60, 40)} label={t('Kapazität {c} h · Nachfrage {d} h', { c: p.capacity, d: p.demand })} />
        <div className="flex gap-2"><Btn size="sm" onClick={() => say(hire(b.id))} data-testid="branch-hire">{t('Kraft einstellen')} (+{eur(BRANCH.staffCost)})</Btn><Btn size="sm" tone="danger" onClick={() => say(close(b.id))} data-testid="branch-close">{t('Filiale schließen')}</Btn></div>
        <p className="text-[0.6875rem] text-slate-500">{t('Vereinfachtes Filial-Modell: Nachfrage aus Marktgröße und Reputation, Verbuchung am Tag 15 jedes Monats.')}</p>
      </div>
    </Card>
  );
}

/** Sprachwahl DE / RU / EN (Einstellungen + Titelbildschirm). */
export function LangSwitch({ compact = false, pill = false }: { compact?: boolean; pill?: boolean }) {
  const lang = useLang(); const set = useSettingsStore((x) => x.set); const t = useT();
  const pick = (id: typeof LANGS[number]['id']) => { void loadLang(id).then(() => set({ lang: id })); };
  if (pill) return (
    <div className="inline-flex items-center rounded-full border border-white/20 bg-[rgba(15,23,42,.55)] p-0.5 text-xs font-semibold backdrop-blur-md" role="group" aria-label={t('Sprache')} data-testid="lang-switch" title={t('RU und EN sind Beta-Übersetzungen')}>
      {LANGS.map((l) => <button key={l.id} type="button" data-native lang={l.id} aria-pressed={lang === l.id} data-testid={`lang-${l.id}`} onClick={() => pick(l.id)} className={`relative min-h-[32px] min-w-[38px] rounded-full px-2.5 uppercase tracking-wide ${lang === l.id ? 'bg-emerald-500 text-white shadow' : 'text-[#e2e8f0] hover:bg-white/10'}`}>{l.id}{l.id !== 'de' && <sup className="ml-0.5 text-[0.5rem] font-bold normal-case text-[#fcd34d]" data-testid={`lang-beta-${l.id}`} title="Beta">β</sup>}</button>)}
    </div>
  );
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={t('Sprache')} data-testid="lang-switch">
      {!compact && <span className="label mr-1">{t('Sprache')}</span>}
      {LANGS.map((l) => <button key={l.id} type="button" data-native lang={l.id} aria-pressed={lang === l.id} data-testid={`lang-${l.id}`} onClick={() => pick(l.id)} className={`min-h-[36px] rounded-lg px-3 text-sm ring-1 ${lang === l.id ? 'bg-emerald-600 text-white ring-emerald-400' : 'bg-slate-800 text-slate-200 ring-slate-700 hover:bg-slate-700'}`}>{l.flag} {l.label}{l.id !== 'de' && <span className="ml-1.5 rounded-full bg-amber-500/90 px-1.5 py-0.5 align-middle text-[0.5625rem] font-bold uppercase tracking-wide text-slate-900" data-testid={`lang-beta-${l.id}`}>Beta</span>}</button>)}
    </div>
  );
}
