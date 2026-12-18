import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import { useT } from '../i18n';
import { Badge, Btn } from './ui';
import { txIssue } from './ChemPick';
import { PAD_IDS, SPONGE_IDS, SUP_BY_ID } from '../data/suppliesCatalog';
import { selOf, compatFx } from '../engine/chemCompat';
import { isTracked, jobKind, supFx, supNeeds, supStock, visitsLeft } from '../engine/suppliesCompat';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { AppSelect } from './AppSelect';

/** Einsatz-Planer: kompakter Status der wichtigsten Kleinteile + Pad-/Schwamm-Wahl, Sprung in den Kleinteile-Berater. */
export default function SupPick({ c, onClose }: { c: ActiveContract; onClose: () => void }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const set = useGameStore((x) => x.setSupSel); const sel = s.supx?.sel?.[c.id];
  const machine = s.machines.find((m) => m.id === c.assignedMachineId); const kd = jobKind(c.offer); const ghs05 = !!selOf(s, c.id)?.p.ghs.includes('GHS05');
  const needs = supNeeds(c.offer, machine, sel, ghs05); const fx = supFx(s, c, machine, compatFx(s, c, machine).q);
  const padOn = kd.floor && !!machine && machine.category !== 'MANUAL_SYSTEM' && machine.category !== 'VACUUM'; const spOn = kd.san || kd.floor;
  const apply = (patch: { pad?: string | null; sponge?: string | null }) => { const r = set(c.id, patch); if (!r.ok) notify(r.message, false); };
  const show = needs.filter((u) => !['sack_klein', 'hs_nitril'].includes(u.id)).slice(0, 6);
  const warn = fx.issues.filter((i) => i.level === 'WARN'); const info = fx.issues.filter((i) => i.level === 'INFO');
  return (<div className="mt-2 rounded-lg bg-slate-800/60 p-2 ring-1 ring-slate-700" data-testid="pl-sup">
    <div className="label mb-1">🧩 {t('Kleinteile für diesen Auftrag')}</div>
    <div className="flex flex-wrap gap-1" data-testid="pl-sup-status">{show.map((u) => { const have = supStock(s, u.id) > 0.04; const low = have && visitsLeft(s, u.id) < 6; const tone = !have ? (isTracked(s, u.id) ? 'red' : undefined) : low ? 'amber' : 'green';
      return <Badge key={u.id} tone={tone}>{have ? (low ? '⚠️' : '✅') : '➖'} {t(SUP_BY_ID[u.id].name)}</Badge>; })}{!show.length && <span className="text-xs text-slate-400">{t('Keine besonderen Kleinteile nötig.')}</span>}</div>
    {(padOn || spOn) && <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
      {padOn && <AppSelect aria-label={t('Maschinenpad')} className="field" value={sel?.pad ?? ''} onChange={(e) => apply({ pad: e.target.value || null })} data-testid="pl-sup-pad"><option value="">{t('— Pad wählen —')}</option>{PAD_IDS.map((id) => <option key={id} value={id}>{t(SUP_BY_ID[id].name)}</option>)}</AppSelect>}
      {spOn && <AppSelect aria-label={t('Schwamm')} className="field" value={sel?.sponge ?? ''} onChange={(e) => apply({ sponge: e.target.value || null })} data-testid="pl-sup-sponge"><option value="">{t('— Schwamm wählen —')}</option>{SPONGE_IDS.map((id) => <option key={id} value={id}>{t(SUP_BY_ID[id].name)}</option>)}</AppSelect>}
    </div>}
    {warn.length > 0 && <ul className="mt-1.5 space-y-1" data-testid="pl-sup-warn">{warn.map((i) => <li key={i.code} className="rounded-lg border border-amber-600 bg-amber-950/50 p-1.5 text-xs text-amber-100">⚠ {txIssue(t, i)}</li>)}</ul>}
    {info.length > 0 && <ul className="mt-1 space-y-1">{info.map((i) => <li key={i.code} className="text-xs text-sky-200">ℹ️ {txIssue(t, i)}</li>)}</ul>}
    <Btn size="sm" tone="ghost" className="mt-1.5" data-testid="pl-sup-buy" onClick={() => { onClose(); useUiStore.getState().goSup({ contractId: c.id }); }}>🧭 {t('Kleinteile besorgen')}</Btn>
  </div>);
}
