import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { Badge, Btn, Card, Empty, PageHeader, eur } from './ui';
import { Avatar } from './Visuals';
import { empSprite } from './Sprite';
import { confirmThen } from './ConfirmModal';
import { AZUBI_YEARS, HWK_EXAM_FEE, lgOf } from '../data/tarifRtv';
import { azubiPayOf, azubiSpeed, azubiYear, canTrain, isAusbildungsbetrieb, maxTrainees, traineesOf, trainerOf, EQ_PAY, UMS_PAYS } from '../engine/ausbildung';
import { laborOf } from '../engine/laborMarket';
import { WD } from '../engine/dispatch';
import { useT } from '../i18n';
import type { GameData } from '../types/state';

const TRACKS = [
  { id: 'AZUBI' as const, icon: '🎓', label: 'Auszubildende/r Gebäudereiniger/in (3 Jahre)', hint: 'Lehrjahr 1: 1.000 € · 2: 1.150 € · 3: 1.300 €. Berufsschule 1–2 Tage/Woche. Danach Geselle (LG 6/7).' },
  { id: 'UMSCHUELER' as const, icon: '🔄', label: 'Umschüler/in (Arbeitsagentur)', hint: 'Agentur trägt den Großteil: 0–400 €/Monat. 6–12 Monate Praxis, danach Übernahme.' },
  { id: 'EQ' as const, icon: '🧪', label: 'Praktikum / Einstiegsqualifizierung (2–4 Wochen)', hint: 'Kennenlernen vor dem Ausbildungsvertrag – senkt das Abbruchrisiko.' },
];
export default function AusbildungView() {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData;
  const can = canTrain(g); const trainer = trainerOf(g); const tr = traineesOf(g); const L = laborOf(g);
  const cands = s.applicants.filter((a) => a.track);
  return (
    <div data-testid="ausb-view">
      <PageHeader title={`🎓 ${t('Ausbildung')}`} hint={t('Eigene Fachkräfte ausbilden: günstig, loyal – aber mit Aufwand.')}>{t('Du brauchst einen Ausbilder: Inhaber mit Meistertitel oder eine Person mit AdA-Schein (Ausbilderschein, Weiterbildung → Karriere).')}</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card title={t('Ausbildungsbetrieb')} tone={isAusbildungsbetrieb(g) ? 'green' : undefined}>
            <div className="flex flex-wrap items-center gap-1.5 text-sm" data-testid="ausb-status">
              {isAusbildungsbetrieb(g) ? <Badge tone="green" title={t('Mindestens ein aktiver Azubi: Ruf-Bonus und Pluspunkte bei öffentlichen Ausschreibungen.')}>🏅 {t('Anerkannter Ausbildungsbetrieb')}</Badge> : <Badge tone="slate">{t('Noch kein Azubi')}</Badge>}
              <Badge tone={trainer ? 'green' : 'red'} data-testid="ausb-trainer">{trainer ? `${t('Ausbilder')}: ${trainer.id === 'founder' ? t('Inhaber (Meister)') : trainer.name}` : t('Kein Ausbilder')}</Badge>
              <Badge tone="slate">{tr.length}/{maxTrainees(g) || 3} {t('Plätze')}</Badge>
            </div>
            {!can.ok && <div role="alert" className="mt-2 rounded-lg border border-amber-800 bg-amber-950/40 p-2 text-xs text-amber-200" data-testid="ausb-lock">🔒 {t(can.why ?? '')}</div>}
            <ul className="mt-2 space-y-0.5 text-xs text-slate-400"><li>💶 {AZUBI_YEARS.map((y) => eur(y.pay)).join(' → ')} {t('pro Monat')} · {t('Tempo')} {AZUBI_YEARS.map((y) => `${Math.round(y.speed * 100)} %`).join(' → ')}</li><li>📝 {t('Gesellenprüfung Teil 1 (Jahr 2) und Teil 2 (Jahr 3), HWK-Gebühr')} {eur(HWK_EXAM_FEE)}</li><li>🏫 {t('Berufsschule: Azubis sind an diesen Tagen automatisch nicht verfügbar.')}</li></ul>
          </Card>
          <Card title={t('Kandidaten suchen')} subtitle={t('Kostenlos über Arbeitsagentur/Kammer – dauert einige Tage.')}>
            <div className="space-y-2">{TRACKS.map((tk) => { const run = L.searches.find((x) => x.track === tk.id); return (
              <div key={tk.id} className="subcard p-2.5 text-sm" data-testid={`track-${tk.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-1"><b>{tk.icon} {t(tk.label)}</b>{run && <Badge tone="amber">{t('läuft')} · {t('bis Tag')} {run.readyDay}</Badge>}</div>
                <div className="mt-0.5 text-xs text-slate-400">{t(tk.hint)}{tk.id === 'EQ' ? ` ${eur(EQ_PAY)} ${t('pro Monat')}.` : tk.id === 'UMSCHUELER' ? ` ${UMS_PAYS.map(eur).join(' / ')}.` : ''}</div>
                {!run && <Btn size="sm" tone="ghost" className="mt-2" disabled={!can.ok} data-testid={`track-go-${tk.id}`} onClick={() => { const r = s.startSearch('BA', 0, tk.id); notify(r.message, r.ok); }}>{t('Suche starten')}</Btn>}
              </div>); })}</div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title={`${t('Bewerber Ausbildung')} (${cands.length})`}>
            {cands.length === 0 && <Empty icon="📭">{t('Keine Kandidaten – starte eine Suche.')}</Empty>}
            <ul className="space-y-2">{cands.map((a) => (
              <li key={a.id} className="subcard flex flex-wrap items-center gap-2 p-2 text-sm" data-testid={`ausb-cand-${a.id}`}>
                <Avatar role="avatar_neuling" gender={a.gender} name={a.name} neutral age={a.age} size={36} />
                <div className="min-w-[8rem] flex-1"><div className="font-medium">{a.name}, {a.age}</div><div className="text-xs text-slate-400">{t(a.track === 'AZUBI' ? 'Azubi' : a.track === 'EQ' ? 'Praktikum (EQ)' : 'Umschüler/in')}</div></div>
                <Btn size="sm" disabled={!can.ok} data-testid={`ausb-hire-${a.id}`} onClick={() => confirmThen({ title: `${a.name}`, okLabel: t('Einstellen'), cost: '', lines: [], effects: [] }, () => { const r = s.hireTrainee(a.id); notify(r.message, r.ok); })}>{t('Einstellen')}</Btn>
                <Btn size="sm" tone="ghost" onClick={() => s.rejectApplicant(a.id)}>{t('Absagen')}</Btn>
              </li>))}</ul>
          </Card>
          <Card title={`${t('Aktive Auszubildende')} (${tr.length})`}>
            {tr.length === 0 && <Empty icon="🎓">{t('Noch niemand in Ausbildung.')}</Empty>}
            <ul className="space-y-2">{tr.map((e) => { const yr = azubiYear(e, s.day); return (
              <li key={e.id} className="subcard p-2 text-sm" data-testid={`ausb-emp-${e.id}`}>
                <div className="flex items-center gap-2"><Avatar role={empSprite(e)} gender={e.gender} name={e.name} age={e.age} exhaustion={e.exhaustion} morale={e.morale} size={36} />
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{e.name}</div>
                    <div className="flex flex-wrap gap-1 text-xs">
                      <Badge tone="violet">{e.form === 'AZUBI' ? `${yr}. ${t('Lehrjahr')}` : e.form === 'UMSCHUELER' ? t('Umschüler/in') : t('Praktikum (EQ)')}</Badge>
                      <Badge tone="slate">{eur(azubiPayOf(e, s.day))}/{t('Mon.')}</Badge><Badge tone="slate">{t('Tempo')} {Math.round(azubiSpeed(e, s.day) * 100)} %</Badge><Badge tone="slate">LG {lgOf(e)}</Badge>
                      {e.form === 'AZUBI' && <span data-testid={`school-${e.id}`}><Badge tone="sky">🏫 {t('Berufsschule')}: {(e.azubi?.school ?? []).map((d) => WD[d]).join(', ')}</Badge></span>}
                      {e.form === 'AZUBI' && yr >= 2 && <Badge tone={e.azubi?.t1 ? 'green' : 'amber'}>{e.azubi?.t1 ? `✓ ${t('Prüfung Teil 1')}` : t('Prüfung Teil 1 offen')}</Badge>}
                    </div></div></div>
                {e.form === 'PRAKTIKANT' && <Btn size="sm" tone="ghost" className="mt-2" data-testid={`eq-azubi-${e.id}`} onClick={() => { const r = s.eqToAzubi(e.id); notify(r.message, r.ok); }}>{t('Ausbildungsvertrag anbieten')}</Btn>}
              </li>); })}</ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
