// v1.37.1: Höhenlogik des Ereignisprotokolls (rein, testbar).
export const LOG_KEY = 'clean-master-eventlog-h-v1';
export const LOG_MIN = 120, LOG_MAX = 900, LOG_DEFAULT = 340;
export const LOG_SIZES = [['S', 180], ['M', 340], ['L', 560], ['XL', 0]] as const; // 0 = unbegrenzt
/** Klemmt die Höhe auf 120–900 px; 0 = unbegrenzt; Müll → Standard. */
export const clampLogH = (h: number): number => (!Number.isFinite(h) ? LOG_DEFAULT : h === 0 ? 0 : Math.max(LOG_MIN, Math.min(LOG_MAX, Math.round(h))));
export function parseLogH(raw: string | null): number { if (raw === null || raw === '') return LOG_DEFAULT; return clampLogH(Number(raw)); }
