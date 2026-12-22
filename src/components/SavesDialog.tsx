import { tr } from '../i18n';
import { askConfirm } from './ConfirmModal';
import { useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { MANUAL_SLOT_COUNT, dataOf, deleteSlot, exportJson, loadData, loadSlot, parseImport, readSlots, saveToSlot, type SaveSlot, type SlotId } from '../store/saves';
import Dialog from './Dialog';
import { Badge, Btn, eur } from './ui';
import { AppSelect } from './AppSelect';

const fmtDate = (iso: string) => { try { return new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }); } catch { return iso; } };
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

/** Spielstände: Autosave + `MANUAL_SLOT_COUNT` Slots (Speichern, Laden, Überschreiben, Löschen) sowie JSON-Export/-Import. */
export default function SavesDialog() {
  const setDialog = useUiStore((s) => s.setDialog);
  const hasGame = useGameStore((s) => !!s.setup);
  const [files, setFiles] = useState(readSlots);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [importTarget, setImportTarget] = useState<'play' | SlotId>('play');
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => setFiles(readSlots());
  const say = (ok: boolean, text: string) => setMsg({ ok, text });

  const rows: { id: SlotId; label: string; slot: SaveSlot | null }[] = [{ id: 'auto', label: '⟳ Autosave', slot: files.auto }, ...files.slots.map((slot, i) => ({ id: i as SlotId, label: `Slot ${i + 1}`, slot }))];
  const save = async (id: SlotId, has: boolean) => {
    if (has && !(await askConfirm({ title: `${id === 'auto' ? 'Autosave' : `Slot ${(id as number) + 1}`} überschreiben?`, danger: true, okLabel: 'Überschreiben' }))) return;
    const r = saveToSlot(id, dataOf(useGameStore.getState())); refresh(); say(r.ok, r.ok ? 'Gespeichert.' : r.error ?? 'Fehler');
  };
  const load = async (id: SlotId) => {
    if (hasGame && !(await askConfirm({ title: 'Aktuelles Spiel ersetzen?', lines: ['Nicht gespeicherter Fortschritt geht verloren.'], danger: true, okLabel: 'Laden' }))) return;
    const r = loadSlot(id); say(r.ok, r.ok ? 'Geladen.' : r.error ?? 'Fehler'); if (r.ok) setDialog(null);
  };
  const del = async (id: SlotId) => { if (await askConfirm({ title: 'Spielstand endgültig löschen?', danger: true, okLabel: 'Löschen' })) { deleteSlot(id); refresh(); say(true, 'Gelöscht.'); } };
  const exportSlot = (slot: SaveSlot) => download(`clean-master_${slot.meta.company.replace(/[^\p{L}\p{N}]+/gu, '-')}_tag${slot.meta.day}.json`, JSON.stringify({ format: 'clean-master-save', version: slot.meta.version, meta: slot.meta, data: slot.data }, null, 1));
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const res = parseImport(await f.text());
    if (!res.ok) { say(false, res.error); return; }
    if (importTarget === 'play') {
      if (hasGame && !(await askConfirm({ title: `Importierten Spielstand „${res.slot.meta.company}“ (Tag ${res.slot.meta.day}) laden?`, lines: ['Das aktuelle Spiel wird ersetzt.'], danger: true, okLabel: 'Laden' }))) return;
      const r = loadData(res.slot.data); say(r.ok, r.ok ? `„${res.slot.meta.company}“ geladen.` : r.error ?? 'Fehler'); if (r.ok) setDialog(null);
    } else {
      const cur = readSlots(); if (importTarget === 'auto') cur.auto = res.slot; else cur.slots[importTarget] = res.slot;
      try { localStorage.setItem('clean-master-slots-v1', JSON.stringify(cur)); say(true, `„${res.slot.meta.company}“ in den Slot importiert.`); } catch { say(false, 'Speicher voll.'); }
      refresh();
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <Dialog title="💾 Spielstände" onClose={() => setDialog(null)} wide>
      {msg && <div role="status" className={`mb-3 rounded-lg border p-2 text-sm ${msg.ok ? 'border-emerald-800 bg-emerald-950/40 text-emerald-200' : 'border-rose-800 bg-rose-950/40 text-rose-200'}`}>{msg.ok ? '✅' : '❌'} {msg.text}</div>}
      <ul className="space-y-2">
        {rows.map(({ id, label, slot }) => (
          <li key={String(id)} className="subcard p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>{label}</b>
              {slot ? <span className="text-[0.6875rem] text-slate-500">{fmtDate(slot.meta.savedAt)} · v{slot.meta.appVersion ?? slot.meta.version}</span> : <Badge>{tr('frei')}</Badge>}
            </div>
            {slot && <div className="mt-1.5 flex flex-wrap gap-1.5"><Badge tone="sky">🏢 {slot.meta.company}</Badge><Badge>📍 {slot.meta.city}</Badge><Badge>📅 Tag {slot.meta.day}</Badge><Badge tone={slot.meta.cash < 0 ? 'red' : 'green'}>💶 {eur(slot.meta.cash)}</Badge><Badge tone="amber">⭐ {slot.meta.reputation} %</Badge></div>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {id !== 'auto' && <Btn size="sm" tone="ghost" disabled={!hasGame} onClick={() => save(id, !!slot)}>{slot ? '↻ Überschreiben' : '💾 Speichern'}</Btn>}
              <Btn size="sm" disabled={!slot} onClick={() => load(id)}>📂 Laden</Btn>
              <Btn size="sm" tone="ghost" disabled={!slot} onClick={() => slot && exportSlot(slot)}>⬇ Export</Btn>
              <Btn size="sm" tone="danger" disabled={!slot} onClick={() => del(id)}>🗑 Löschen</Btn>
            </div>
          </li>
        ))}
      </ul>
      <div className="subcard mt-4 p-3 text-sm">
        <div className="label">JSON-Datei</div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn tone="ghost" size="sm" disabled={!hasGame} onClick={() => download(`clean-master_aktuell_tag${useGameStore.getState().day + 1}.json`, exportJson(dataOf(useGameStore.getState())))}>⬇ Aktuelles Spiel exportieren</Btn>
          <AppSelect aria-label="Importziel" className="field !w-auto" value={String(importTarget)} onChange={(e) => setImportTarget(e.target.value === 'play' ? 'play' : e.target.value === 'auto' ? 'auto' : (Number(e.target.value) as SlotId))}>
            <option value="play">Import → direkt spielen</option><option value="auto">Import → Autosave-Slot</option>{Array.from({ length: MANUAL_SLOT_COUNT }, (_, i) => <option key={i} value={i}>Import → Slot {i + 1}</option>)}
          </AppSelect>
          <label className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg bg-slate-800 px-3 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700">⬆ Datei wählen…<input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
        </div>
      </div>
      <p className="mt-3 text-[0.6875rem] text-slate-500">Der Autosave wird nach jeder gespielten Schicht aktualisiert. Alte Spielstände werden beim Laden automatisch auf die neue Version aufgerüstet.</p>
    </Dialog>
  );
}
