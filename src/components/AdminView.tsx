import FirmaView from './FirmaView';
import MarktView from './MarktView';
import BueroView from './BueroView';
import PartnerContracts from './PartnerContracts';
import SpecView from './SpecView';
import OutpostsView from './OutpostsView';
import MarketingView from './MarketingView';
import { tr } from '../i18n';
import { useUiStore, type AdminSub } from '../store/useUiStore';
import { useGameStore } from '../store/useGameStore';
import { stageOf } from '../engine/guide';
import { useSettingsStore } from '../store/useSettingsStore';

/** Büro → Verwaltung: Firma/Karriere/Betriebsrat · Büro & Vertrieb · Konkurrenz & M&A. */
export default function AdminView() {
  const sub = useUiStore((u) => u.adminSub); const goAdmin = useUiStore((u) => u.goAdmin);
  const stage = stageOf(useGameStore((s) => s.day), useSettingsStore((x) => x.guidance));
  const items: { id: AdminSub; label: string; stage: number }[] = [{ id: 'firm', label: '🏛 Firma & Karriere', stage: 1 }, { id: 'spec', label: '🎯 Spezialisierung', stage: 2 }, { id: 'outposts', label: '🏢 Filialen', stage: 3 }, { id: 'mkt', label: '📣 Marke & Kampagnen', stage: 1 }, { id: 'hq', label: '🖥 Büro & Vertrieb', stage: 1 }, { id: 'partner', label: '🤝 Partner', stage: 2 }, { id: 'market', label: '🏆 Konkurrenz & M&A', stage: 3 }];
  const shown = items.filter((i) => stage >= i.stage); const cur = shown.some((i) => i.id === sub) ? sub : 'firm';
  return (
    <div>
      <div role="tablist" aria-label="Verwaltung" className="mb-3 flex flex-wrap gap-1.5" data-testid="admin-tabs">
        {shown.map((i) => <button key={i.id} role="tab" aria-selected={cur === i.id} data-testid={`admin-${i.id}`} onClick={() => goAdmin(i.id)} className={`min-h-[40px] rounded-lg px-3 text-sm ring-1 ${cur === i.id ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{tr(i.label)}</button>)}
      </div>
      {cur === 'firm' && <FirmaView />}{cur === 'spec' && <SpecView />}{cur === 'outposts' && <OutpostsView />}{cur === 'mkt' && <MarketingView />}{cur === 'hq' && <BueroView part="admin" />}{cur === 'partner' && <PartnerContracts />}{cur === 'market' && <MarktView />}
    </div>
  );
}
