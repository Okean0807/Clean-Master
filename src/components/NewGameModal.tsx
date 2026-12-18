import { useState } from 'react';
import { useT } from '../i18n';
import { readSlots, saveToSlot, SLOT_COUNT, type SlotId } from '../store/saves';
import type { GameData } from '../types/state';
import { Btn, eur } from './ui';
import { AppSelect } from './AppSelect';

/** v1.62: Slot-Wahl (frei oder überschreibbar) + Speichern einer Partie – gemeinsam für „Neues Spiel“ und die Gründungs-Bestätigung. */
export function SlotSaveRow({ source, onSaved, testid = 'ng' }: { source: GameData | null; onSaved?: (slot: number) => void; testid?: string }) {
  const t = useT(); const slots = readSlots().slots; const firstFree = slots.findIndex((x) => !x); const [pick, setPick] = useState(String(firstFree >= 0 ? firstFree : 0)); const [msg, setMsg] = useState<string | null>(null); const [armed, setArmed] = useState(false);
  if (!source?.setup) return null;
  const occ = slots[Number(pick)];
  const label = (i: number) => { const s = slots[i]; return s ? `${t('Slot')} ${i + 1}: ${s.meta.company} · ${t('Tag')} ${s.meta.day} (${t('überschreiben')})` : `${t('Slot')} ${i + 1}: ${t('frei')}`; };
  const save = () => { if (occ && !armed) { setArmed(true); return; } setArmed(false); const r = saveToSlot(Number(pick) as SlotId, source); if (r.ok) { setMsg(`✓ ${t('Gespeichert in Slot')} ${Number(pick) + 1}`); onSaved?.(Number(pick)); } else setMsg(`⚠ ${t(r.error ?? 'Fehler')}`); };
  return (
    <div className="subcard mt-2 space-y-1.5 p-2.5" data-testid={`${testid}-saverow`}>
      <div className="text-xs text-slate-300">💾 {source.setup.companyName} · {t('Tag')} {source.day + 1} · {eur(Math.round(source.cash))}</div>
      <AppSelect aria-label={t('Spielstand-Slot')} className="field" value={pick} onChange={(e) => { setPick(e.target.value); setArmed(false); setMsg(null); }} data-testid={`${testid}-slot`}>{Array.from({ length: SLOT_COUNT }, (_, i) => <option key={i} value={String(i)}>{label(i)}</option>)}</AppSelect>
      {occ && <div role="alert" className="rounded-lg bg-amber-500/15 p-1.5 text-xs text-amber-200" data-testid={`${testid}-overwrite`}>⚠ {t('Slot belegt: überschreibt')} „{occ.meta.company}“ · {t('Tag')} {occ.meta.day}{armed ? ` – ${t('Zum Bestätigen noch einmal tippen')}` : ''}</div>}
      <Btn size="sm" tone={armed ? 'danger' : 'ghost'} data-testid={`${testid}-save`} onClick={save}>{armed ? `⚠ ${t('Ja, überschreiben')}` : `💾 ${t('In Slot speichern')}`}</Btn>
      {msg && <div role="status" className="text-xs text-emerald-400" data-testid={`${testid}-msg`}>{msg}</div>}
    </div>
  );
}

/** „Neues Spiel“ bei laufender Partie: erst sichern oder bewusst verwerfen. */
export default function NewGameModal({ game, onProceed, onCancel }: { game: GameData; onProceed: () => void; onCancel: () => void }) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={t('Laufendes Spiel verwerfen?')} data-testid="newgame-modal" onClick={onCancel}>
      <div className="card max-h-[88vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-100">{t('Laufendes Spiel verwerfen?')}</h2>
        <p className="mt-1.5 text-sm text-slate-300">{t('Nicht gespeicherter Fortschritt geht verloren. Du kannst die aktuelle Partie vorher in einem Slot sichern.')}</p>
        <SlotSaveRow source={game} />
        <div className="mt-3 flex flex-col gap-2">
          <Btn tone="danger" data-testid="newgame-discard" onClick={onProceed}>{t('Neu beginnen (ohne Speichern)')}</Btn>
          <Btn tone="ghost" data-testid="newgame-cancel" onClick={onCancel}>{t('Abbrechen')}</Btn>
        </div>
      </div>
    </div>
  );
}
