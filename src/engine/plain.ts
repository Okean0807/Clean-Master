/** v1.10: Klare, lebendige Formulierungen statt Kanzleideutsch. Rein. */
export function marginPlain(pct: number): { text: string; tone: 'red' | 'amber' | 'green' } {
  if (pct < 0) return { text: `Hier legst du drauf: Von 100 € Umsatz bleiben dir −${Math.abs(Math.round(pct))} €.`, tone: 'red' };
  if (pct < 8) return { text: `Knapp: Von 100 € Umsatz bleiben nur ${Math.round(pct)} € hängen.`, tone: 'amber' };
  return { text: `Gutes Geschäft: Von 100 € Umsatz bleiben ${Math.round(pct)} € übrig.`, tone: 'green' };
}
export function overtimePlain(hours: number, limit: number): string {
  if (hours > limit) return `Das Team schiebt ${Math.round(hours - limit)} Std. Überstunden – das gibt Ärger.`;
  return hours > limit * 0.85 ? 'Fast am Limit – eine Schicht mehr und es wird eng.' : 'Arbeitszeit im grünen Bereich.';
}
export function worksPlain(wishers: number, need: number): string {
  return wishers >= need ? `${wishers} Leute wünschen sich einen Betriebsrat – jetzt ist der richtige Moment.` : wishers > 0 ? `${wishers} Person wünscht sich einen Betriebsrat – es brauchen mindestens ${need}.` : 'Niemand fordert einen Betriebsrat. Solange das Team zufrieden ist, bleibt das so.';
}
