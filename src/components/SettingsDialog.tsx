import { useT } from '../i18n';
import { LangSwitch } from './V135';
import { GUIDANCE_LABEL, ACCENT_LABEL, FONT_LABEL, SIZE_LABEL, THEME_LABEL, useSettingsStore, type GuidanceId, type AccentId, type FontFamilyId, type FontSizeId, type ThemeId } from '../store/useSettingsStore';
import { useUiStore } from '../store/useUiStore';
import Dialog from './Dialog';
import { Btn } from './ui';
import { AudioSettingsSection } from './AudioUi';

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  const t = useT();
  return (
    <fieldset className="mb-4">
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(options) as T[]).map((k) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-[40px] rounded-lg px-3 text-sm ring-1 ${value === k ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-950 text-slate-300 ring-slate-700 hover:bg-slate-800'}`}>{t(options[k])}</button>)}
      </div>
    </fieldset>
  );
}

/** Einstellungen: Schriftart, Textgröße, Farbschema, Akzentfarbe – sofort sichtbar und in localStorage gespeichert. */
export default function SettingsDialog() {
  const st = useSettingsStore();
  const t = useT();
  const setDialog = useUiStore((s) => s.setDialog);
  return (
    <Dialog title={`⚙️ ${t('Einstellungen')}`} onClose={() => setDialog(null)}>
      <div className="mb-4"><LangSwitch /></div>
      <AudioSettingsSection />
      <fieldset className="mb-3"><legend className="label">{t('Live-Uhr')}</legend>
        <label className="flex min-h-[40px] items-center gap-2 text-sm"><input type="checkbox" data-testid="set-autopause" checked={st.autoPause} onChange={(e) => st.set({ autoPause: e.target.checked })} />{t('Auto-Pause bei Ereignissen')}</label>
        <p className="mt-1 text-xs text-slate-400">{t('Stoppt die Uhr, sobald ein neues Ereignis (Krankmeldung, Panne, Notdienst …) eintrifft, damit du reagieren kannst.')}</p>
      </fieldset>
      <fieldset className="mb-4">
        <legend className="label">{t('Spielhilfe (Freischaltung der Bereiche)')}</legend>
        <div className="flex flex-wrap gap-1.5">{(Object.keys(GUIDANCE_LABEL) as GuidanceId[]).map((k) => <button key={k} type="button" aria-pressed={st.guidance === k} onClick={() => st.set({ guidance: k })} className={`min-h-[40px] rounded-lg px-3 text-sm ring-1 ${st.guidance === k ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-950 text-slate-300 ring-slate-700 hover:bg-slate-800'}`}>{GUIDANCE_LABEL[k].label}</button>)}</div>
        <p className="mt-1 text-xs text-slate-400">{GUIDANCE_LABEL[st.guidance].hint}. {t('„Alles sofort“ ist für Fortgeschrittene.')}</p>
      </fieldset>
      <div className="mb-4"><div className="label">{t('Rundgang')}</div><button type="button" className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700" onClick={() => { st.set({ tutorial: 'RUN', tutorialStep: 0 }); setDialog(null); }}>{t('▶ Rundgang neu starten')}</button><p className="mt-1 text-xs text-slate-400">{t('Kurze Einführung mit Hervorhebung der wichtigsten Bereiche.')}</p></div>
      <Choice<FontFamilyId> label={t('Schriftart')} value={st.font} options={FONT_LABEL} onChange={(font) => st.set({ font })} />
      <Choice<FontSizeId> label={t('Textgröße')} value={st.size} options={SIZE_LABEL} onChange={(size) => st.set({ size })} />
      <Choice<ThemeId> label={t('Farbschema / Hintergrund')} value={st.theme} options={THEME_LABEL} onChange={(theme) => st.set({ theme })} />
      <fieldset className="mb-4">
        <legend className="label">{t('Akzentfarbe der Buttons')}</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ACCENT_LABEL) as AccentId[]).map((k) => (
            <button key={k} type="button" aria-pressed={st.accent === k} onClick={() => st.set({ accent: k })} className={`flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-sm ring-2 ${st.accent === k ? 'bg-slate-800 ring-slate-100' : 'bg-slate-950 ring-slate-700'}`}>
              <i className="inline-block h-4 w-4 rounded-full" style={{ background: ACCENT_LABEL[k].css }} />{t(ACCENT_LABEL[k].label)}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="subcard mb-4 p-3 text-sm"><div className="label">{t('Vorschau')}</div><p>{t('Reinigungsauftrag „Treppenhaus Gartenstraße“:')} <b>1.234 €</b> {t('Kasse, Reputation 62 %.')}</p><div className="mt-2 flex gap-2"><Btn>{t('Primär-Button')}</Btn><Btn tone="ghost">{t('Sekundär')}</Btn></div></div>
      <div className="flex justify-between"><Btn tone="ghost" onClick={st.reset}>{t('Zurücksetzen')}</Btn><Btn onClick={() => setDialog(null)}>{t('Fertig')}</Btn></div>
      <p className="mt-3 text-[0.6875rem] text-slate-500">{t('Gespeichert im Browser (localStorage) – gilt auch für neue Spiele.')}</p>
    </Dialog>
  );
}
