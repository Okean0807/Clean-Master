import { trN } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { MAINT, assetBook, levelOf, machineCostFor, maintEffect, maintOf, vehicleDown } from '../engine/maintenance';
import { askConfirm } from './ConfirmModal';
import { notify } from '../store/notify';
import { useT } from '../i18n';
import { Badge, Btn, Card, eur } from './ui';
import type { MachineItem, FleetVehicle } from '../types/game';
import type { GameData } from '../types/state';

const LV = { OK: { tone: 'green' as const, label: 'in Ordnung' }, WARN: { tone: 'amber' as const, label: 'Wartung fällig' }, OVERDUE: { tone: 'red' as const, label: 'Wartung überfällig' }, DOWN: { tone: 'red' as const, label: 'ausgefallen' } };

/** v1.53: Wartungsstatus + Wartungsbutton (mit Kostenbestätigung, Rückgängig über die Undo-Leiste) für ein Fahrzeug oder Gerät. */
export function MaintRow({ kind, item }: { kind: 'V' | 'M'; item: FleetVehicle | MachineItem }) {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData;
  const down = kind === 'V' ? vehicleDown(item as FleetVehicle, s.day) : !!(item as MachineItem).brokenDown;
  const lv = levelOf(g, item.id, item.condition, kind, down); const w = maintOf(g).warn[item.id];
  const cost = kind === 'V' ? MAINT.vehicleCost : machineCostFor(g, item as MachineItem); const fx = maintEffect(kind, item.condition, down);
  const left = w ? Math.max(0, w.due - s.day) : null;
  const go = async () => {
    const name = kind === 'V' ? (item as FleetVehicle).modelName : (item as MachineItem).name;
    const ok = await askConfirm({ title: `${t('Wartung')}: ${name}`, cost: eur(cost), effects: [`${t('Zustand')} ${Math.round(item.condition)} % → ${MAINT.restore} %`, down ? t('Sperre wird aufgehoben') : t('Ausfallrisiko sinkt'), `${t('Kasse')}: ${eur(s.cash)} → ${eur(s.cash - cost)}`, t('Mit „Rückgängig“ unten kannst du es zurücknehmen.')] });
    if (!ok) return; const r = kind === 'V' ? s.serviceVehicle(item.id) : s.repairMachine(item.id); notify(r.message, r.ok);
  };
  return (
    <div data-testid={`maint-${item.id}`} className="mt-1.5 rounded-lg bg-slate-800/60 p-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={LV[lv].tone}>{lv === 'WARN' ? '🟡' : lv === 'OK' ? '🟢' : '🔴'} {t(LV[lv].label)}{left !== null && lv === 'WARN' ? ` · ${t('Frist')} ${trN(left, 'Tage')}` : ''}</Badge>
        <span className="text-slate-400">{t(fx.text)}</span>
      </div>
      {lv !== 'OK' || item.condition < 80 ? <div className="mt-1.5"><Btn size="sm" data-testid={`maint-btn-${item.id}`} tone={lv === 'OK' ? 'ghost' : 'primary'} onClick={() => void go()}>🔧 {t('Wartung')} · {eur(cost)}</Btn></div> : null}
    </div>
  );
}

/** Anlagenwert, Abschreibung und Wartungskosten (Anzeige, kein Geldfluss außer Wartung). */
export function AssetCard() {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData; const b = assetBook(g); const m = maintOf(g);
  const warn = Object.keys(m.warn).length;
  return (
    <Card title={`📉 ${t('Anlagen & Wartung')}`} tone={warn ? 'amber' : 'slate'} subtitle={t('Fahrzeuge und Geräte verlieren Wert und Zustand – rechtzeitige Wartung ist billiger als ein Ausfall.')}>
      <div data-testid="asset-card" className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="subcard p-2"><div className="label !text-[10px] !tracking-normal leading-tight break-words">{t('Anlagenwert')}</div><b className="text-base">{eur(b.value)}</b></div>
        <div className="subcard p-2"><div className="label !text-[10px] !tracking-normal leading-tight break-words">{t('Abschreibung pro Monat')}</div><b className="text-base">{eur(b.monthlyDepr)}</b></div>
        <div className="subcard p-2"><div className="label !text-[10px] !tracking-normal leading-tight break-words">{t('Wartung bisher')}</div><b className="text-base">{eur(m.spent)}</b></div>
      </div>
      <p className="mt-1.5 text-[0.6875rem] text-slate-400">{warn ? `🟡 ${warn} ${t('Position(en) mit Wartungsfrist.')} ` : ''}{t('Abschreibung ist eine Rechengröße (linear: Fahrzeuge 60, Geräte 48 Monate) – bares Geld fließt nur bei Kauf und Wartung.')}</p>
    </Card>
  );
}
