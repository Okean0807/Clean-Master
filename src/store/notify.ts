import { useUiStore } from './useUiStore';
import { sfx } from '../engine/audio';

/** v1.29: Rückmeldung als Toast (ersetzt window.alert): grün bei Erfolg, gelb bei Hinweis/Fehler. v1.66: dazu Ton (success/warn). */
export const notify = (text: string, ok = false): void => {
  sfx(ok ? 'success' : 'warn');
  useUiStore.getState().flash(text, ok ? 'green' : 'amber');
};
