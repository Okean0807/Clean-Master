import { useState } from 'react';
import { useT } from '../i18n';
import { readSlots, saveToSlot, deleteSlot, MANUAL_SLOT_COUNT, type SlotId } from '../store/saves';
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
      <AppSelect aria-label={t('Spielstand-Slot')} className="field" value={pick} onChange={(e) => { setPick(e.target.value); setArmed(false); setMsg(null); }} data-testid={`${testid}-slot`}>{Array.from({ length: MANUAL_SLOT_COUNT }, (_, i) => <option key={i} value={String(i)}>{label(i)}</option>)}</AppSelect>
      {occ && <div role="alert" className="rounded-lg bg-amber-500/15 p-1.5 text-xs text-amber-200" data-testid={`${testid}-overwrite`}>⚠ {t('Slot belegt: überschreibt')} „{occ.meta.company}“ · {t('Tag')} {occ.meta.day}{armed ? ` – ${t('Zum Bestätigen noch einmal tippen')}` : ''}</div>}
      <Btn size="sm" tone={armed ? 'danger' : 'ghost'} data-testid={`${testid}-save`} onClick={save}>{armed ? `⚠ ${t('Ja, überschreiben')}` : `💾 ${t('In Slot speichern')}`}</Btn>
      {msg && <div role="status" className="text-xs text-emerald-400" data-testid={`${testid}-msg`}>{msg}</div>}
    </div>
  );
}

/** v1.72.1: „Neues Spiel“ ist nie blockiert – Autoslot-Start, Überschreiben oder Löschen eines Slots direkt im Dialog. */
export default function NewGameModal({ game, onProceed, onCancel }: { game: GameData; onProceed: () => void; onCancel: () => void }) {
  const t = useT();
  const [files, setFiles] = useState(readSlots);
  const [armed, setArmed] = useState<{ kind: 'save' | 'del'; i: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => setFiles(readSlots());
  const act = (kind: 'save' | 'del', i: number, has: boolean) => {
    if (has && !(armed && armed.kind === kind && armed.i === i)) { setArmed({ kind, i }); setMsg(null); return; }
    setArmed(null);
    if (kind === 'del') { deleteSlot(i as SlotId); setMsg(`🗑 ${t('Slot')} ${i + 1}: ${t('gelöscht')}`); }
    else { const r = saveToSlot(i as SlotId, game); setMsg(r.ok ? `✓ ${t('Gespeichert in Slot')} ${i + 1}` : `⚠ ${r.error ?? ''}`); }
    refresh();
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={t('Neues Spiel starten')} data-testid="newgame-modal" onClick={onCancel}>
      <div className="card max-h-[88vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-100">{t('Neues Spiel starten')}</h2>
        <p className="mt-1.5 text-sm text-slate-300">{t('Deine {n} manuellen Slots bleiben unberührt. Nur der Autosave wird durch die neue Partie ersetzt.', { n: MANUAL_SLOT_COUNT })}</p>
        <Btn size="lg" className="mt-3 w-full" data-testid="newgame-discard" onClick={onProceed}>▶ {t('Neu beginnen (in Autosave)')}</Btn>
        <div className="mt-4 text-xs font-semibold text-slate-300">💾 {t('Laufende Partie vorher sichern (optional)')}: {game.setup?.companyName} · {t('Tag')} {game.day + 1} · {eur(Math.round(game.cash))}</div>
        <ul className="mt-1.5 space-y-1.5" data-testid="newgame-slots">
          {files.slots.map((sl, i) => {
            const sv = armed?.kind === 'save' && armed.i === i; const dl = armed?.kind === 'del' && armed.i === i;
            return (
              <li key={i} className="subcard flex flex-wrap items-center justify-between gap-1.5 p-2 text-xs" data-testid={`newgame-slot-${i}`}>
                <div className="min-w-0 flex-1 basis-40"><b className="text-slate-100">{t('Slot')} {i + 1}</b>{sl ? <span className="block break-words text-slate-300">{sl.meta.company} · {t('Tag')} {sl.meta.day} · {eur(Math.round(sl.meta.cash))}</span> : <span className="block text-slate-400">{t('frei')}</span>}</div>
                <div className="flex gap-1.5">
                  <Btn size="sm" tone={sv ? 'danger' : 'ghost'} data-testid={`newgame-save-${i}`} onClick={() => act('save', i, !!sl)}>{sv ? `⚠ ${t('Ja, überschreiben')}` : sl ? t('Überschreiben') : `💾 ${t('Speichern')}`}</Btn>
                  {sl && <Btn size="sm" tone={dl ? 'danger' : 'ghost'} data-testid={`newgame-del-${i}`} onClick={() => act('del', i, true)}>{dl ? `⚠ ${t('Wirklich löschen')}` : `🗑 ${t('Löschen')}`}</Btn>}
                </div>
              </li>
            );
          })}
        </ul>
        {msg && <div role="status" className="mt-2 text-xs text-emerald-400" data-testid="newgame-msg">{msg}</div>}
        <Btn tone="ghost" className="mt-3 w-full" data-testid="newgame-cancel" onClick={onCancel}>{t('Abbrechen')}</Btn>
      </div>
    </div>
  );
}
