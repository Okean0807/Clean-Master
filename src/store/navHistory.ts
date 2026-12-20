import { create } from 'zustand';
import { useUiStore } from './useUiStore';

/** v1.64: Verlauf der Seiten (Reiter/Unterseiten/Detail-Karten/Dialoge) über die Browser-History: Zurück-Geste schließt zuerst den Dialog, dann geht sie eine Seite zurück – statt das Spiel zu verlassen. Reine UI, kein Spielstand. */
interface Snap { tab: string; adminSub: string; planSub: string; modal: string | null }
const MAX = 40;
let stack: Snap[] = []; let restoring = false; let installed = false;
export const useNavStore = create<{ depth: number }>(() => ({ depth: 0 }));
const modalOf = (u: ReturnType<typeof useUiStore.getState>): string | null => u.mapFull ? 'mapfull' : u.offerDetail ? `offer:${u.offerDetail.id}` : u.dialog ? `dialog:${u.dialog}` : u.feedback ? 'feedback' : u.legal ? `legal:${u.legal}` : null;
const snapOf = (): Snap => { const u = useUiStore.getState(); return { tab: u.tab, adminSub: u.adminSub, planSub: u.planSub, modal: modalOf(u) }; };
const same = (a: Snap, b: Snap) => a.tab === b.tab && a.modal === b.modal && (a.tab !== 'admin' || a.adminSub === b.adminSub) && (a.tab !== 'plan' || a.planSub === b.planSub);
const sync = () => useNavStore.setState({ depth: Math.max(0, stack.length - 1) });
/** Beim Spielstart/-wechsel: Verlauf zurücksetzen. */
export function resetNav(): void { stack = [snapOf()]; sync(); if (typeof window !== 'undefined') window.history.replaceState({ cm: 0 }, ''); }
/** Eine Seite zurück (Pfeil im Kopf); true, wenn es etwas gab. */
export function navBack(): boolean { if (stack.length <= 1 || typeof window === 'undefined') return false; window.history.back(); return true; }
export function installNavHistory(): void {
  if (installed || typeof window === 'undefined') return; installed = true; resetNav();
  useUiStore.subscribe(() => {
    const u = useUiStore.getState(); if (restoring) return;
    if (u.screen !== 'game') { if (stack.length > 1) { stack = [snapOf()]; sync(); } return; }
    const now = snapOf(); const top = stack[stack.length - 1]; if (top && same(top, now)) { stack[stack.length - 1] = now; return; }
    stack.push(now); if (stack.length > MAX) stack.shift(); window.history.pushState({ cm: stack.length }, ''); sync();
  });
  window.addEventListener('popstate', () => {
    const u = useUiStore.getState(); if (u.screen !== 'game') return;
    if (stack.length <= 1) { window.history.pushState({ cm: 1 }, ''); return; } // Wurzel: im Spiel bleiben
    stack.pop(); const t = stack[stack.length - 1]; restoring = true;
    useUiStore.setState({ tab: t.tab as never, adminSub: t.adminSub as never, planSub: t.planSub as never, offerDetail: null, dialog: null, feedback: false, legal: null, mapFull: t.modal === 'mapfull' });
    restoring = false; sync(); if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0 });
  });
}
/** v1.69.0: Vollbild-Karte schließen – über die History, damit „Zurück“ und ✕ dasselbe tun. */
export function closeMapFull(): void { if (!useUiStore.getState().mapFull) return; if (!navBack()) useUiStore.getState().setMapFull(false); }
