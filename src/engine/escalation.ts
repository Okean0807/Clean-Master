/** Was passiert bei Fristablauf? Klartext, damit nichts „still“ bestraft wird (v1.51). */
export function escalationOf(e: { kind: string; phase?: string; amount?: number; violations?: string[]; followUp?: boolean }, left: number): string {
  const when = left === 0 ? 'Heute läuft die Frist ab.' : left === 1 ? 'Morgen läuft die Frist ab.' : 'Bei Fristablauf';
  const lead = left <= 1 ? when + ' Ohne Antwort:' : 'Ohne Antwort bei Fristablauf:';
  if (e.kind === 'COMPLAINT') return `${lead} Ruf −1,5, Kundenzufriedenheit −8 % – der Kunde kann kündigen.`;
  if (e.kind === 'INSPECTION' && e.phase === 'NOTICE') return `${lead} Kontrolle ohne Vorbereitung – es zählt der aktuelle Zustand.`;
  if (e.kind === 'INSPECTION') return (e.violations ?? []).length ? `${lead} doppeltes Bußgeld (ca. ${((e.amount ?? 0) * 2).toLocaleString('de-DE')} €), Ruf −3${e.followUp ? '' : ', Nachkontrolle in 14 Tagen'}.` : `${lead} Misstrauen der Behörde, Ruf −0,5.`;
  return `${lead} es wird automatisch die schlechteste Option gewählt.`;
}
