import { trN } from '../i18n';
import { useState } from 'react';
import { distOf, allPlaces } from '../engine/cityBind';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n';
import type { GameData } from '../types/state';
import { OUTPOST, outpostsOf, outpostLocked, outpostCosts, managerCandidates, canOpenOutpost, outpostCatchment, weeklySavingMin, outpostRent, baseDistricts, closeFits } from '../engine/outposts';
import { notify } from '../store/notify';
import { useSettingsStore } from '../store/useSettingsStore';
import { confirmThen } from './ConfirmModal';
import { Badge, Btn, Card, eur } from './ui';
import { AppSelect } from './AppSelect';

/** v1.57: Büro → Verwaltung → Filialen: bis zu 2 Stützpunkte in anderen Stadtteilen (nächste Basis für Anfahrt, mehr Lager, mehr Anfragen). */
export default function OutpostsView() {
  const s = useGameStore(); const guidance = useSettingsStore((x) => x.guidance); const g = { ...(s as unknown as GameData), guidance }; const t = useT();
  const list = outpostsOf(g); const lock = outpostLocked(g); const mgrs = managerCandidates(g);
  const [dist, setDist] = useState(''); const [mgr, setMgr] = useState('');
  const bases = baseDistricts(g); const free = allPlaces(g.setup).filter((d) => !bases.includes(d.id));
  const dsel = dist && free.some((d) => d.id === dist) ? dist : free[0]?.id ?? ''; const msel = mgr && mgrs.some((e) => e.id === mgr) ? mgr : mgrs[0]?.id ?? '';
  const name = (id: string) => distOf(g.setup, id)?.name ?? id; const mName = (id: string) => g.employees.find((e) => e.id === id)?.name ?? t('(frei)');
  const costs = dsel ? outpostCosts(g, dsel) : null; const err = dsel && msel ? canOpenOutpost(g, dsel, msel) : (mgrs.length ? null : t('Leitung: Objektleiter (Weiterbildung) oder Inhaber mit Meistertitel nötig.'));
  const save = weeklySavingMin(g);
  const open = () => { if (!costs) return; confirmThen({ title: `🏢 ${t('Stützpunkt eröffnen')}: ${name(dsel)}`, cost: eur(costs.total), okLabel: t('Eröffnen'), lines: [`${t('Kaution')} ${eur(costs.deposit)} (${t('bei Schließung zurück')}) + ${t('Einrichtung')} ${eur(costs.setup)}`, `${t('Miete')} ${eur(costs.rent)}/${t('Monat')}`, `${t('Leitung')}: ${mName(msel)}`], effects: [`+${OUTPOST.chem} l ${t('Chemie-Lager')}`, `+${OUTPOST.gear} ${t('Inventar-Plätze')}`, `+${OUTPOST.machines} ${t('Geräte-Plätze')}`] }, () => { const r = s.openOutpost(dsel, msel); notify(r.message, r.ok); }); };
  const close = (id: string) => { const f = closeFits(g, id); const o = list.find((x) => x.id === id)!; confirmThen({ title: `${t('Stützpunkt schließen')}: ${name(o.districtId)}`, danger: true, okLabel: t('Schließen'), lines: [`${t('Kaution zurück')}: ${eur(o.deposit)}`, !f.chem || !f.gear || !f.machines ? t('Achtung: Lager/Geräte passen danach nicht mehr in den Hauptstandort – erst abbauen.') : t('Ausstattung bleibt erhalten (Platz im Hauptstandort ist da).')] }, () => { const r = s.closeOutpost(id); notify(r.message, r.ok); }); };
  return (
    <div className="space-y-3" data-testid="outposts-view">
      <Card title={`🏢 ${t('Filialen & Standorte')}`} subtitle={t('Bis zu {n} Stützpunkte in anderen Stadtteilen: kürzere Anfahrt, mehr Lager, mehr Anfragen aus dem Umkreis.', { n: OUTPOST.max })}>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge tone={list.length ? 'green' : 'slate'}><span data-testid="op-count">{list.length}/{OUTPOST.max}</span> {t('Stützpunkte')}</Badge>
          <Badge tone="amber" title={t('Monatliche Miete aller Stützpunkte – in Finanzen und Kassenprognose enthalten.')}>{t('Miete')} <span data-testid="op-rent">{eur(outpostRent(g))}/{t('Monat')}</span></Badge>
          <Badge tone="sky" title={t('Eingesparte Fahrminuten je Woche gegenüber „nur Hauptsitz“ (Anfahrt/Rückfahrt zur nächsten Basis).')}>{t('Anfahrt')} <span data-testid="op-save">−{save} {t('Min./Woche')}</span></Badge>
        </div>
        {lock && <p className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs text-amber-200" data-testid="op-lock">🔒 {t(lock)}</p>}
      </Card>
      {list.map((o) => (
        <div key={o.id} className="subcard p-2.5" data-testid={`op-${o.districtId}`}>
          <div className="flex flex-wrap items-center gap-2"><b className="min-w-0 flex-1 break-words text-sm">🏢 {name(o.districtId)}</b><Btn size="sm" tone="ghost" data-testid={`op-close-${o.districtId}`} onClick={() => close(o.id)}>{t('Schließen')}</Btn></div>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
            <Badge tone="slate">{t('Leitung')}: {mName(o.managerId)}</Badge><Badge tone="amber">{t('Miete')} {eur(o.rent)}/{t('Monat')}</Badge><Badge tone="slate">{t('Kaution')} {eur(o.deposit)}</Badge>
            <Badge tone="green">+{OUTPOST.chem} l · +{OUTPOST.gear} {t('Inventar')} · +{trN(OUTPOST.machines, 'Geräte')}</Badge>
          </div>
          <p className="mt-1.5 break-words text-[0.6875rem] text-slate-400">{t('Umkreis mit mehr Anfragen')}: {outpostCatchment(g, o).map(name).join(', ')}</p>
        </div>))}
      {list.length < OUTPOST.max && (
        <Card title={`➕ ${t('Neuer Stützpunkt')}`} subtitle={t('Voraussetzung: Stufe 3, Leitung mit Objektleiter-Zertifikat oder Meistertitel.')}>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs"><span className="label">{t('Stadtteil')}</span><AppSelect data-testid="op-district" value={dsel} onChange={(e) => setDist(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-lg bg-slate-800 px-2 text-sm ring-1 ring-slate-700">{free.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</AppSelect></label>
            <label className="text-xs"><span className="label">{t('Leitung')}</span><AppSelect data-testid="op-manager" value={msel} onChange={(e) => setMgr(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-lg bg-slate-800 px-2 text-sm ring-1 ring-slate-700">{mgrs.length === 0 && <option value="">{t('— niemand verfügbar —')}</option>}{mgrs.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</AppSelect></label>
          </div>
          {costs && <p className="mt-2 break-words text-xs text-slate-300" data-testid="op-costs">{t('Kaution & Einrichtung')}: <b>{eur(costs.total)}</b> ({eur(costs.deposit)} {t('Kaution')} + {eur(costs.setup)} {t('Einrichtung')}) · {t('Miete')} {eur(costs.rent)}/{t('Monat')}</p>}
          {err && <p className="mt-1 text-xs text-rose-300" data-testid="op-err">{t(err)}</p>}
          <div className="mt-2"><Btn data-testid="op-open" disabled={!!err || !costs} onClick={open}>🏢 {t('Stützpunkt eröffnen')}</Btn></div>
        </Card>)}
    </div>
  );
}
