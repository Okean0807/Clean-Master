import { useEffect, useLayoutEffect, useState } from 'react';
import { tr, useLang } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useUiStore, type TabId } from '../store/useUiStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { Btn } from './ui';
import { stageOf } from '../engine/stage';

export interface TutorialStep { id: string; tab: TabId; sub?: 'pack'; target: string; title: string; text: string; textAuto?: string }
/** Kurzer Rundgang (6 Schritte) über der echten Oberfläche: Ziel wird hervorgehoben, nichts wird blockiert. */
export const TUTORIAL_STEPS: TutorialStep[] = [
  { id: 'now', tab: 'dash', target: '[data-tour="now"]', title: '1 · „Was jetzt?“', text: 'Hier sagt dir das Spiel immer den nächsten sinnvollen Schritt. Folge einfach dem Knopf.' },
  { id: 'lights', tab: 'dash', target: '[data-tour="lights"]', title: '2 · Drei Ampeln', text: 'Geld, Kunden, Bereit: Grün heißt alles gut, Gelb Vorsicht, Rot muss sofort gelöst werden.' },
  { id: 'offers', tab: 'offers', target: '[data-tour="offers"]', title: '3 · Dein erster Auftrag', text: 'Hier liegen Anfragen. Wähle eine passende, schlage Preis & Mitarbeiter vor und gib das Angebot ab.' },
  { id: 'pack', tab: 'plan', sub: 'pack', target: '[data-tour="pack"]', title: '4 · Rucksack prüfen', text: 'Schlüssel, Chemie, Tücher: Ist alles dabei? Im manuellen Modus ergänzt „Alles ergänzen“ fehlende Teile.', textAuto: 'Schlüssel, Chemie, Tücher: Ist alles dabei? Im Auto-Modus packt das Spiel automatisch – hier siehst du nur, was gerade fehlt.' },
  { id: 'start', tab: 'dash', target: '[data-tour="start"]', title: '5 · Tag starten', text: '„Nächster Tag“ lässt die Zeit laufen. Vor riskanten Starts warnt dich das Spiel.' },
  { id: 'goals', tab: 'dash', target: '[data-tour="goals"]', title: '6 · Ziele & Kalender', text: 'Kleine Ziele bringen Belohnungen. Im Kalender siehst du Fristen, Zahlungen und Termine auf einen Blick.' },
];

interface Rect { x: number; y: number; w: number; h: number }
export default function TutorialOverlay() { useLang();
  const mode = useSettingsStore((s) => s.tutorial); const step = useSettingsStore((s) => s.tutorialStep); const set = useSettingsStore((s) => s.set);
  const hasGame = useGameStore((s) => !!s.setup); const day = useGameStore((s) => s.day);
  const goPlan = useUiStore((u) => u.goPlan); const setTab = useUiStore((u) => u.setTab); const dialog = useUiStore((u) => u.dialog); const guard = useUiStore((u) => u.guard);
  const [rect, setRect] = useState<Rect | null>(null);
  const active = hasGame && (mode === 'RUN' || (mode === 'AUTO' && day < 2)) && step < TUTORIAL_STEPS.length && !dialog && !guard;
  const st = TUTORIAL_STEPS[Math.min(step, TUTORIAL_STEPS.length - 1)];
  const packAuto = useGameStore((s) => s.packMode !== 'MANUAL');
  const stage1 = useGameStore((s) => stageOf(s.day, s.guidance)) < 2; // v1.47: Rucksack ist an Tag 1 noch gesperrt → Schritt überspringen
  useEffect(() => { if (active && stage1 && st.id === 'pack') set({ tutorialStep: step + 1 }); }, [active, stage1, st.id, step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (active) { if (st.sub) goPlan(st.sub); else setTab(st.tab); } }, [active, step]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!active) { setRect(null); return; }
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector(st.target) as HTMLElement | null;
      if (!el) { setRect(null); return; }
      if (!scrolled) { scrolled = true; el.scrollIntoView({ block: 'center', behavior: 'auto' }); }
      const b = el.getBoundingClientRect(); const pad = 6;
      const x1 = Math.max(4, b.left - pad), x2 = Math.min(window.innerWidth - 4, b.right + pad), y1 = Math.max(4, b.top - pad), y2 = Math.min(window.innerHeight - 4, b.bottom + pad);
      const nr = { x: Math.round(x1), y: Math.round(y1), w: Math.max(24, Math.round(x2 - x1)), h: Math.max(24, Math.min(Math.round(window.innerHeight * 0.42), Math.round(y2 - y1))) }; // v1.48: im Viewport geklemmt (hohe Bereiche: nur der obere Teil)
      setRect((o) => (o && o.x === nr.x && o.y === nr.y && o.w === nr.w && o.h === nr.h ? o : nr));
    };
    measure(); const t = window.setInterval(measure, 250); window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true);
    return () => { window.clearInterval(t); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [active, step, st.target]);

  if (!active) return null;
  const last = step >= TUTORIAL_STEPS.length - 1;
  const next = () => (last ? set({ tutorial: 'OFF', tutorialStep: 0 }) : set({ tutorialStep: step + 1 }));
  const skip = () => set({ tutorial: 'OFF', tutorialStep: 0 });
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const top = !!rect && rect.y + rect.h / 2 > vh * 0.55; // Tooltip gegenüber vom Ziel
  return (
    <div className="pointer-events-none fixed inset-0 z-[65]" aria-live="polite" data-testid="tutorial">
      {rect && <div className="absolute rounded-xl ring-2 ring-accent-400" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, boxShadow: '0 0 0 9999px rgba(2,6,23,0.62)' }} />}
      <div role="dialog" aria-label="Tutorial" className={`pointer-events-auto absolute inset-x-3 ${top ? 'top-16' : 'bottom-20 sm:bottom-6'} mx-auto max-w-md space-y-2 rounded-2xl border border-accent-600 bg-slate-900 p-3 shadow-xl`}>
        <div className="flex items-center justify-between text-xs text-slate-400"><span>{tr(`Rundgang`)} {step + 1}/{TUTORIAL_STEPS.length}</span><button type="button" className="underline" onClick={skip}>{tr(`Überspringen`)}</button></div>
        <div className="font-semibold text-slate-100">{tr(st.title)}</div>
        <p className="text-sm text-slate-300">{tr(packAuto && st.textAuto ? st.textAuto : st.text)}</p>
        <div className="flex justify-between gap-2">
          <Btn size="sm" tone="ghost" disabled={step === 0} onClick={() => set({ tutorialStep: Math.max(0, step - 1) })}>{tr(`Zurück`)}</Btn>
          <Btn size="sm" onClick={next}>{tr(last ? 'Fertig' : 'Weiter')}</Btn>
        </div>
      </div>
    </div>
  );
}
