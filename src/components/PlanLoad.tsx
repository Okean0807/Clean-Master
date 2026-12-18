import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import { useT } from '../i18n';
import { Badge, Btn } from './ui';
import { loadStatus, trLoad } from '../engine/beladung';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';

/** Einsatz-Planer: Beladung für diesen Auftrag (Laderaum, Dach, Rucksack) mit Auto-Beladung und Sprung in die Beladung. */
export default function PlanLoad({ c, onClose }: { c: ActiveContract; onClose: () => void }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const auto = useGameStore((x) => x.autoLoad); const go = useUiStore((x) => x.goBeladung); const setMode = useGameStore((x) => x.setPackMode);
  const st = loadStatus(s, c.id); if (!st || !st.emp) return null;
  const run = () => { const msgs: string[] = []; if (st.vehicle) { const r = auto('veh', st.vehicle.id); msgs.push(r.message); } const r2 = auto('emp', st.emp!.id); msgs.push(r2.message); notify(msgs.map((m) => trLoad(t, m)).join(' · '), true); };
  const roofTone = st.ladderWhere === 'ROOF' || st.ladderWhere === 'BODY' ? 'green' : 'amber';
  return (
    <div className="mt-2 rounded-lg bg-slate-800/60 p-2 ring-1 ring-slate-700" data-testid="pl-load">
      <div className="label mb-1">📦 {t('Beladung für den Einsatz')}</div>
      <div className="flex flex-wrap gap-1 text-xs" data-testid="pl-load-status">
        {st.vehicle ? <Badge tone="sky">🚐 {st.vehicle.modelName}</Badge> : <Badge tone="slate">🚶 {t('ohne Fahrzeug')}</Badge>}
        {st.body && <Badge tone="slate">{`${t('Laderaum')} ${st.body.slots}/${st.body.capSlots}`}</Badge>}
        {st.vehicle && <Badge tone={st.roof.rack ? 'sky' : 'slate'}>{`🪜 ${t('Dach')}: ${st.roof.rack ? `${st.roof.used}/${st.roof.cap}` : t('kein Dachträger')}`}</Badge>}
        {st.needsLadder && <Badge tone={roofTone}>{st.ladderWhere === 'ROOF' ? `🪜 ${t('Leiter auf dem Dach')} ✓` : st.ladderWhere === 'BODY' ? `🪜 ${t('Leiter im Laderaum')} ✓` : `🪜 ${t('Leiter fehlt')}`}</Badge>}
        <Badge tone={st.mode === 'MANUAL' ? 'green' : 'slate'}>{st.mode === 'MANUAL' ? `🖐 ${t('Manuell')}` : `⚙️ ${t('Automatisch')}`}</Badge>
      </div>
      {st.mode === 'MANUAL' && st.issues.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs text-amber-600" data-testid="pl-load-warn">{st.issues.map((i) => <li key={i}>{trLoad(t, i)}</li>)}</ul>}
      {st.mode === 'AUTO' && <p className="mt-1 text-[11px] text-slate-400">{t('Automatik aktiv: vor jedem Einsatz wird passend gepackt. Deine Beladung unten wird erst im manuellen Modus verbindlich.')} <button type="button" className="underline" data-testid="pl-load-manual" onClick={() => setMode('MANUAL')}>{t('Manuell einschalten')}</button></p>}
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <Btn size="sm" data-testid="pl-load-auto" onClick={run}>⚡ {t('Automatisch aus dem Lager laden')}</Btn>
        <Btn size="sm" tone="ghost" data-testid="pl-load-open" onClick={() => { onClose(); go(st.vehicle ? { tab: 'veh', id: st.vehicle.id } : { tab: 'emp', id: st.emp!.id }); }}>{t('Beladung öffnen')}</Btn>
      </div>
    </div>
  );
}
