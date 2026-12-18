import type { GameData } from '../types/state';
import { generateOffer } from './jobGenerator';
import { iso } from './dynamics';
import { TAX, taxOf } from './tax';
import { ECON } from './simulation';

/** v1.35: Backoffice-Rollen mit klar benannten Wirkungen (Zahlen kommen aus den echten Engine-Formeln). */
export type BackRole = 'DISPOSITION' | 'BUCHHALTUNG' | 'VERTRIEB';
export const BACK_INFO: Record<BackRole, { icon: string; label: string; en: string; ru: string }> = {
  DISPOSITION: { icon: '🗓', label: 'Disposition', en: 'Dispatcher', ru: 'Диспетчер' },
  BUCHHALTUNG: { icon: '🧾', label: 'Buchhaltung', en: 'Bookkeeper', ru: 'Бухгалтер' },
  VERTRIEB: { icon: '🤝', label: 'Vertrieb', en: 'Sales', ru: 'Менеджер по продажам' },
};
const has = (s: GameData, r: BackRole) => (s.officeStaff ?? []).some((o) => o.role === r);
export const backRoles = (s: GameData): Record<BackRole, boolean> => ({ DISPOSITION: has(s, 'DISPOSITION'), BUCHHALTUNG: has(s, 'BUCHHALTUNG'), VERTRIEB: has(s, 'VERTRIEB') });

export function backofficeLines(s: GameData, role: BackRole): string[] {
  const staff = (s.officeStaff ?? []).filter((o) => o.role === role); const b = staff.reduce((a, o) => a + o.efficiencyBonus, 0);
  if (role === 'DISPOSITION') return [`Wegezeit −${Math.round(Math.min(0.4, b) * 100)} % (Tour & Vertretung)`, 'Weniger Leerlauf durch Doppelbelegung – weniger Fahrtlohn und Kraftstoff'];
  if (role === 'BUCHHALTUNG') return [`Steuerberater/Lohnabrechnung entfällt (≈ ${ECON.bookkeepingFixed} € + ${ECON.payrollPerHead} €/Kopf ab dem 4. MA gespart)`, `Zahlungsziel B2B −${Math.round(b * 20)} Tage (Rechnungen schneller eingetrieben)`, 'Warnt früh vor der Kleinunternehmer-Grenze (ab 60 %)', 'Betrugsprüfung kostenlos'];
  return ['Mehr B2B-Anfragen (Hausverwaltung/Mittelstand) – ca. alle 6 Tage eine zusätzliche', `Zuschlagschance +${Math.round(b * 100)} Pkt. bei Hausverwaltung/Mittelstand`, 'Bessere Verhandlung bei Gegenangeboten und Ausschreibungen'];
}

/** Täglich: Vertrieb bringt zusätzliche B2B-Anfragen, Buchhaltung warnt vor der Kleinunternehmer-Grenze. Rein hash-basiert (kein Spiel-RNG). */
export function backofficeTick(s: GameData, log: (t: 'INFO' | 'WARNING' | 'SUCCESS' | 'DANGER', x: string) => void): void {
  if (s.boss || !s.setup) return;
  if (has(s, 'VERTRIEB') && s.offers.filter((o) => !o.tpl && !o.mktSrc).length < 10 && iso(`${s.day}|lead`) < 0.17) {
    let n = 0; const hr = () => iso(`${s.day}|leadr|${n++}`); const o = generateOffer(hr, s.setup.districts, { segments: ['HAUSVERWALTUNG', 'MITTELSTAND'] });
    if (!o.isUrgentNotdienst && !o.isSubcontractFromCorp) { s.offers.push({ ...o, id: `${o.id}v${s.day}` }); log('INFO', `🤝 Vertrieb: neue B2B-Anfrage von ${o.clientName}.`); }
  }
  if (has(s, 'BUCHHALTUNG') && s.setup.taxStatus === 'KLEINUNTERNEHMER' && s.day % 15 === 0) {
    const t = taxOf(s); const used = t.revenueYear / (t.lastYear === null ? TAX.limitPrev : TAX.limitPrev);
    if (used >= 0.6 && used < 0.95) log('WARNING', `🧾 Buchhaltung: ${Math.round(used * 100)} % der Kleinunternehmer-Grenze (${TAX.limitPrev.toLocaleString('de-DE')} €) erreicht – frühzeitig Regelbesteuerung planen.`);
  }
}
