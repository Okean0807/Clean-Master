import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type FontFamilyId = 'standard' | 'lesbar' | 'mono';
export type FontSizeId = 'klein' | 'standard' | 'gross' | 'sehr_gross';
export type ThemeId = 'soft3d' | 'graphit' | 'blau' | 'hell' | 'kontrast';
export type AccentId = 'emerald' | 'blau' | 'amber' | 'violett' | 'koralle';
export type GuidanceId = 'AUTO' | 'EINSTEIGER' | 'VOLL';
export type TutorialMode = 'AUTO' | 'RUN' | 'OFF';
export interface Settings { lang?: 'de' | 'ru' | 'en'; font: FontFamilyId; size: FontSizeId; theme: ThemeId; accent: AccentId; guidance: GuidanceId; tutorial: TutorialMode; tutorialStep: number; autoPause: boolean }

export const DEFAULT_SETTINGS: Settings = { lang: 'de', font: 'standard', size: 'standard', theme: 'soft3d', accent: 'emerald', guidance: 'AUTO', tutorial: 'AUTO', tutorialStep: 0, autoPause: true };
export const GUIDANCE_LABEL: Record<GuidanceId, { label: string; hint: string }> = {
  AUTO: { label: 'Schrittweise (empfohlen)', hint: 'Tag 1: Basis · Tag 2–3: Team & Lager · ab Tag 4: alles' },
  EINSTEIGER: { label: 'Einsteiger (langsamer)', hint: 'Basis bis Tag 3, Team & Lager bis Tag 7, danach alles' },
  VOLL: { label: 'Alles sofort', hint: 'Alle Bereiche von Anfang an' },
};
export const FONT_LABEL: Record<FontFamilyId, string> = { standard: 'Standard-UI', lesbar: 'Groß & gut lesbar (serifenlos)', mono: 'Monospace' };
export const SIZE_LABEL: Record<FontSizeId, string> = { klein: 'Klein', standard: 'Standard', gross: 'Groß', sehr_gross: 'Sehr groß' };
export const THEME_LABEL: Record<ThemeId, string> = { soft3d: 'Soft-3D (hell, plastisch)', graphit: 'Dunkles Graphit', blau: 'Tiefes Blau', hell: 'Helles Tageslicht', kontrast: 'Hoher Kontrast' };
export const ACCENT_LABEL: Record<AccentId, { label: string; css: string }> = {
  emerald: { label: 'Smaragd', css: '#10b981' }, blau: { label: 'Blau', css: '#3b82f6' }, amber: { label: 'Bernstein', css: '#f59e0b' }, violett: { label: 'Violett', css: '#8b5cf6' }, koralle: { label: 'Koralle', css: '#f43f5e' },
};

/** Setzt die Einstellungen als data-Attribute auf <html> (CSS-Variablen in themes.css/index.css). */
export function applySettings(s: Settings) {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  r.dataset.font = s.font; r.lang = s.lang ?? 'de'; r.dataset.size = s.size; r.dataset.theme = s.theme; r.dataset.accent = s.accent;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.theme === 'soft3d' ? '#eef3f8' : s.theme === 'hell' ? '#f8fafc' : s.theme === 'kontrast' ? '#000000' : s.theme === 'blau' ? '#06102a' : '#020617');
}

/** Persistiert in localStorage (`clean-master-settings-v1`), unabhängig vom Spielstand. */
export const useSettingsStore = create<Settings & { set: (p: Partial<Settings>) => void; reset: () => void }>()(
  persist(
    (set) => ({ ...DEFAULT_SETTINGS, set: (p) => set(p), reset: () => set({ ...DEFAULT_SETTINGS }) }),
    {
      name: 'clean-master-settings-v1',
      version: 2, // v1.37: alte helle Oberfläche (hell/light) → soft3d (Kontrast bleibt geprüft nur dort)
      migrate: (persisted, v) => { const p = (persisted ?? {}) as { theme?: string }; if (v < 2 && (p.theme === 'hell' || p.theme === 'light')) p.theme = 'soft3d'; return p as never; },
      partialize: (s) => ({ lang: s.lang, font: s.font, size: s.size, theme: s.theme, accent: s.accent, guidance: s.guidance, tutorial: s.tutorial, tutorialStep: s.tutorialStep, autoPause: s.autoPause }) as never,
      merge: (persisted, current) => ({ ...current, ...DEFAULT_SETTINGS, ...(persisted as Partial<Settings>) }),
    },
  ),
);
useSettingsStore.subscribe((s) => applySettings(s));
applySettings(useSettingsStore.getState());
