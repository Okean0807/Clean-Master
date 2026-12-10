import { useUiStore } from './useUiStore';

/** v1.29: Rückmeldung als Toast (ersetzt window.alert): grün bei Erfolg, gelb bei Hinweis/Fehler. */
export const notify = (text: string, ok = false): void => useUiStore.getState().flash(text, ok ? 'green' : 'amber');
