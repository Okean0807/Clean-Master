import type { PageId } from '../store/useUiStore';

/** v1.26 (ClMa_030): 7 Ordner-Reiter von links nach rechts – jede Seite genau an einem Ort. */
export type SectionId = 'buero' | 'kunden' | 'einkauf' | 'lager' | 'leute' | 'stadt' | 'menue';
export const SECTIONS: { id: SectionId; icon: string; label: string; subs: PageId[] }[] = [
  { id: 'buero', icon: '🏢', label: 'Büro', subs: ['dash', 'cal', 'events', 'offers', 'comms', 'books', 'admin'] },
  { id: 'kunden', icon: '🤝', label: 'Kunden', subs: ['clients', 'jobs'] },
  { id: 'einkauf', icon: '🛒', label: 'Einkauf', subs: ['buy_chem', 'buy_gear', 'buy_tech', 'buy_car', 'buy_market'] },
  { id: 'lager', icon: '📦', label: 'Lager', subs: ['st_chem', 'st_gear', 'st_tech', 'st_fleet', 'pack'] },
  { id: 'leute', icon: '👥', label: 'Mitarbeiter', subs: ['crew', 'teams', 'staff', 'ausb', 'train'] },
  { id: 'stadt', icon: '🗺', label: 'Stadtplan', subs: ['plan'] },
  { id: 'menue', icon: '☰', label: 'Menü', subs: ['menu'] },
];
export { };
export const sectionOf = (tab: PageId): SectionId => SECTIONS.find((x) => x.subs.includes(tab))?.id ?? 'buero';
