import { create } from 'zustand';

/** v1.26 (ClMa_030): 7 Ordner-Reiter (Büro · Kunden · Einkauf · Lager · Mitarbeiter · Stadtplan · Menü), Unterseiten = TabId. */
export type PageId = 'dash' | 'cal' | 'events' | 'offers' | 'comms' | 'books' | 'admin' | 'clients' | 'jobs' | 'buy_chem' | 'buy_gear' | 'buy_tech' | 'buy_car' | 'buy_market' | 'st_chem' | 'st_gear' | 'st_tech' | 'st_fleet' | 'pack' | 'crew' | 'teams' | 'staff' | 'ausb' | 'train' | 'plan' | 'menu';
/** Alte Tab-Namen (Engine-Hinweise, alte Nachrichten in Spielständen) werden auf die neuen Seiten umgeleitet. */
export type TabId = PageId | 'store' | 'gear' | 'fleet' | 'office' | 'firm' | 'market';
export type AdminSub = 'firm' | 'spec' | 'hq' | 'partner' | 'market' | 'outposts' | 'mkt';
import { resolveTab } from '../engine/guide';
/** Reiner UI-Zustand (nicht persistiert): aktiver Tab, damit Hinweise zu einem Bereich springen können. */
export type PlanSub = 'map' | 'week' | 'month' | 'pack';
export type DialogId = 'settings' | 'saves' | 'help' | null;
export type Screen = 'title' | 'game';
export type LegalTab = 'impressum' | 'datenschutz' | 'hinweis';
export interface StartGuardState { n: number; risks: import('../engine/startGuard').StartRisk[] }
export interface Toast { id: number; text: string; tone: 'green' | 'amber' | 'red' | 'sky' }
let toastId = 0;
export const useUiStore = create<{ /** v1.69.0: Vollbild-Karte */ mapFull: boolean; setMapFull: (v: boolean) => void; offerDetail: { kind: 'offer' | 'contract'; id: string } | null; openOffer: (id: string) => void; openContract: (id: string) => void; closeOffer: () => void; focusOffer: string | null; setFocusOffer: (id: string | null) => void; screen: Screen; setScreen: (s: Screen) => void; ignored: { day: number; ids: string[] }; guard: StartGuardState | null; setGuard: (g: StartGuardState | null) => void; toasts: Toast[]; flash: (text: string, tone?: Toast['tone']) => void; dismissToast: (id: number) => void; tab: PageId; setTab: (t: TabId) => void; adminSub: AdminSub; goAdmin: (s: AdminSub) => void; planSub: PlanSub; goPlan: (s: PlanSub) => void; dialog: DialogId; setDialog: (d: DialogId) => void; feedback: boolean; openFeedback: () => void; closeFeedback: () => void; legal: LegalTab | null; openLegal: (t: LegalTab) => void; closeLegal: () => void; buyHighlight: string | null; /** v1.55: Sprung in den Großmarkt mit Filter */ marketJump: import('../engine/specializationReady').MarketGo | null; goMarket: (go: import('../engine/specializationReady').MarketGo) => void; clearMarketJump: () => void; /** v1.59: Sprung in den Chemie-Berater (Aufgabe/Vertrag/Produkt vorbelegt) */ chemJump: { task?: string; contractId?: string; product?: string } | null; goChem: (j: { task?: string; contractId?: string; product?: string }) => void; clearChemJump: () => void; /** v1.60: Sprung in den Kleinteile-Berater (Aufgabe/Vertrag/Artikel vorbelegt) */ belJump: { tab: 'veh' | 'emp' | 'crew'; id?: string } | null; goBeladung: (j: { tab: 'veh' | 'emp' | 'crew'; id?: string }) => void; clearBelJump: () => void; supJump: { task?: string; contractId?: string; item?: string } | null; goSup: (j: { task?: string; contractId?: string; item?: string }) => void; clearSupJump: () => void; goBuy: (hint: 'tech' | 'chem' | 'gear' | 'car', id?: string) => void; clearHighlight: () => void }>((set, get) => ({
  screen: 'title', setScreen: (screen) => { set({ screen, dialog: null }); if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0 }); },
  ignored: { day: -1, ids: [] }, guard: null, setGuard: (guard) => set({ guard }),
  toasts: [], dismissToast: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
  flash: (text, tone = 'green') => { if (get().toasts.some((x) => x.text === text)) return; const id = ++toastId; set({ toasts: [{ id, text, tone }] }); /* v1.50: nur ein Toast, keine Duplikate */ if (typeof window !== 'undefined') window.setTimeout(() => get().dismissToast(id), 4500); },
  adminSub: 'firm', goAdmin: (adminSub) => { set({ tab: 'admin', adminSub }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  tab: 'dash', setTab: (raw) => { const r = resolveTab(raw as string); set(r.admin ? { tab: r.tab, adminSub: r.admin } : { tab: r.tab }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  planSub: 'pack', goPlan: (planSub) => { set(planSub === 'pack' ? { tab: 'pack', planSub } : { tab: 'plan', planSub }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  mapFull: false, setMapFull: (mapFull) => set({ mapFull }),
  dialog: null, setDialog: (dialog) => set(dialog ? { dialog, offerDetail: null, feedback: false, legal: null } : { dialog }), // v1.50: Dialoge stapeln sich nicht
  offerDetail: null, openOffer: (id) => set({ offerDetail: { kind: 'offer', id }, dialog: null, feedback: false, legal: null }), openContract: (id) => set({ offerDetail: { kind: 'contract', id }, dialog: null, feedback: false, legal: null }), closeOffer: () => set({ offerDetail: null }), focusOffer: null, setFocusOffer: (focusOffer) => set({ focusOffer }),
  feedback: false, openFeedback: () => set({ feedback: true, dialog: null, offerDetail: null, legal: null }), closeFeedback: () => set({ feedback: false }),
  legal: null, openLegal: (legal) => set({ legal, dialog: null, offerDetail: null, feedback: false }), closeLegal: () => set({ legal: null }),
  /** v1.41: „Im Einkauf besorgen“ – springt zur passenden Einkauf-Unterseite und hebt das Produkt hervor. */
  buyHighlight: null, clearHighlight: () => set({ buyHighlight: null }),
  chemJump: null, clearChemJump: () => set({ chemJump: null }),
  belJump: null, clearBelJump: () => set({ belJump: null }),
  goBeladung: (j) => { set({ tab: 'pack', belJump: j }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  supJump: null, clearSupJump: () => set({ supJump: null }),
  goSup: (j) => { set({ tab: 'buy_gear', supJump: j }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  goChem: (j) => { set({ tab: 'buy_chem', chemJump: j }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  marketJump: null, clearMarketJump: () => set({ marketJump: null }),
  goMarket: (go) => { set({ tab: 'buy_market', marketJump: go }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  goBuy: (hint, id) => { set({ tab: hint === 'tech' ? 'buy_tech' : hint === 'chem' ? 'buy_chem' : hint === 'car' ? 'buy_car' : 'buy_gear', buyHighlight: id ?? null }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
}));
