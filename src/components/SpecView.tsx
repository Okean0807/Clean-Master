import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n';
import type { GameData } from '../types/state';
import { SPECS, SPEC_CATS, SPEC_ORDER, SPEC_BID, SPEC_DISCOUNT, LEVEL_VISITS, GOOD_Q, OFF_PROFILE_W, BASE_SPEC_W, type SpecId } from '../data/specializations';
import { SERVICE_TPLS } from '../data/catalogServices';
import { specLevel, specOf, specProgress, specSlots } from '../engine/specialization';
import { seasonTpls } from '../engine/specializationOffers';
import { SEASON_INFO, seasonOf } from '../engine/season';
import { confirmThen } from './ConfirmModal';
import { Badge, Bar, Btn, Card } from './ui';

/** v1.55: Büro → Verwaltung → Spezialisierung – 19 Fachrichtungen in 6 Kategorien, Plätze wachsen mit der Firma, Fortschritt je Stufe und Boni. */
export default function SpecView() {
  const [openCat, setOpenCat] = useState<Record<string, boolean>>({});
  const s = useGameStore(); const g = s as unknown as GameData; const t = useT(); const sl = specSlots(g); const st = specOf(g); const se = SEASON_INFO[seasonOf(g.day)];
  const toggle = (id: SpecId) => {
    if (st.chosen.includes(id)) confirmThen({ title: t('Spezialisierung abgeben?'), lines: [t('Einsätze bleiben gutgeschrieben, aber Bonus und Rabatt entfallen, bis du sie wieder wählst.')], okLabel: t('Abgeben') }, () => { s.specDrop(id); });
    else confirmThen({ title: `${t('Spezialisierung wählen?')} ${t(SPECS[id].label)}`, cost: `${t('Kosten')}: 0 €`, lines: [`+${Math.round(SPEC_BID[1] * 100)} % ${t('Zuschlag')} · −${Math.round(SPEC_DISCOUNT[1] * 100)} % ${t('Einkauf')}`], effects: [`${t('Auswirkung auf die Kasse')}: ±0 €`, t('Jederzeit abgebbar – Fortschritt bleibt gutgeschrieben')], okLabel: t('Wählen') }, () => { s.specChoose(id); });
  };
  return (
    <div className="space-y-3" data-testid="spec-view">
      <Card title={`🎯 ${t('Spezialisierung')}`} subtitle={t('Starte als Allrounder und baue bis zu {n} Profile auf. Stufen wachsen durch erledigte Profil-Einsätze mit Qualität ab {q} %.', { n: sl.max, q: GOOD_Q })}>
        <div className="flex flex-wrap items-center gap-2 text-xs"><Badge tone={sl.used ? 'green' : 'slate'} title={t('Aktive Spezialisierungen')}><span data-testid="spec-slots">{sl.used}/{sl.max}</span></Badge><span className="text-slate-300">{sl.used ? t('Aktive Profile erhalten mehr Anfragen, Zuschlag-Bonus, Lieferanten-Rabatt und Kundenvertrauen.') : t('Aktuell Allrounder – noch kein Profil gewählt.')}</span></div>
        <p className="mt-1.5 text-[0.6875rem] text-slate-400">{t('Stufe 2 ab {a} und Stufe 3 ab {b} guten Profil-Einsätzen.', { a: LEVEL_VISITS[0], b: LEVEL_VISITS[1] })} {t('Daueraufträge ohne Profil-Vorlage zählen nur zu {p} % (gewöhnliche Unterhaltsreinigung {u} %), Profil-Aufträge voll.', { p: Math.round(OFF_PROFILE_W * 100), u: Math.round(BASE_SPEC_W * 100) })} · {se.icon} {t('Saison')}: {t(se.label)}</p>
      </Card>
      <div className="space-y-2" data-testid="spec-grid">
        {SPEC_CATS.map((cat) => {
          const ids = SPEC_ORDER.filter((id) => SPECS[id].cat === cat.id); const act = ids.filter((id) => specLevel(g, id) > 0).length;
          const open = openCat[cat.id] ?? act > 0;
          return (
            <div key={cat.id} data-testid={`spec-cat-${cat.id}`} className="subcard p-2">
              <button type="button" className="flex w-full select-none items-center gap-2 text-left" aria-expanded={open} data-testid={`spec-cat-toggle-${cat.id}`} onClick={() => setOpenCat((m) => ({ ...m, [cat.id]: !open }))}>
                <span className="text-xl" aria-hidden>{cat.icon}</span><b className="min-w-0 flex-1 break-words text-sm leading-tight">{t(cat.label)}</b>
                <Badge tone={act ? 'green' : 'slate'} title={t('Aktive Spezialisierungen')}>{`${act}/${ids.length}`}</Badge><span aria-hidden className="text-slate-400">{open ? '▲' : '▼'}</span>
              </button>
              {open && <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SPEC_ORDER.filter((id) => SPECS[id].cat === cat.id).map((id) => {
            const sp = SPECS[id]; const lv = specLevel(g, id); const on = lv > 0; const pr = specProgress(g, id); const n = SERVICE_TPLS.filter((x) => x.spec === id).length; const full = !on && sl.used >= sl.max;
            return (
              <div key={id} data-testid={`spec-${id}`} data-on={on ? '1' : '0'} className={`subcard p-2.5 ${on ? 'ring-2 ring-emerald-500/60' : ''}`}>
                <div className="flex items-start gap-2"><span className="text-2xl" aria-hidden>{sp.icon}</span><div className="min-w-0 flex-1"><b className="block break-words text-sm leading-tight">{t(sp.label)}</b><span className="text-[0.6875rem] text-slate-400">{t('Auftragsarten: {n}', { n })}</span></div>
                  {on ? <Badge tone="green" title={t('Aktuelle Stufe')}>{`${t('Stufe')} ${lv}`}</Badge> : <Badge tone="slate">{t('inaktiv')}</Badge>}</div>
                <p className="mt-1.5 text-xs text-slate-300">{t(sp.short)}</p>
                <p className="mt-1 text-[0.6875rem] text-slate-400">{t(sp.examples)}</p>
                <div className="mt-1.5 flex flex-wrap gap-1" data-testid={`spec-bonus-${id}`}>
                  <Badge tone="sky" title={t('Bonus auf die Zuschlag-Chance im Profil')}>{t('+{n} % Zuschlag-Chance', { n: Math.round(SPEC_BID[Math.max(1, lv)] * 100) })}</Badge>
                  <Badge tone="amber" title={t('Rabatt beim Profil-Lieferanten im Großmarkt')}>{`−${Math.round(SPEC_DISCOUNT[Math.max(1, lv)] * 100)} % ${t('Einkauf')}`}</Badge>
                </div>
                {on && <div className="mt-1.5">{pr ? <Bar value={pr.pct} tone="sky" label={`${t('Weg zu Stufe')} ${lv + 1}`} right={`${pr.have}/${pr.need}`} /> : <div className="text-[0.6875rem] text-emerald-300">★ {t('Höchste Stufe erreicht')}</div>}</div>}
                <div className="mt-2"><Btn size="sm" tone={on ? 'ghost' : 'primary'} disabled={full} data-testid={`spec-toggle-${id}`} onClick={() => toggle(id)}>{on ? t('Abgeben') : full ? t('Alle Plätze belegt') : t('Wählen')}</Btn></div>
              </div>
            );
          })}
              </div>}
            </div>
          );
        })}
      </div>
      <Card title={`${se.icon} ${t('Gefragt in dieser Saison')}`} subtitle={t('Diese Auftragsarten kommen jetzt häufiger – Profile zuerst.')}>
        <ul className="flex flex-wrap gap-1.5" data-testid="season-tpls">{seasonTpls(g).map((x) => <li key={x.id}><Badge tone={st.chosen.includes(x.spec) ? 'green' : 'slate'}>{SPECS[x.spec].icon} {t(x.label)}</Badge></li>)}</ul>
      </Card>
    </div>
  );
}
