/**
 * v1.41.1 (ClMa_052): Angaben des Betreibers für Impressum und Datenschutzerklärung.
 * WICHTIG: Vor dem öffentlichen Betrieb ALLE Platzhalter in eckigen Klammern durch echte Angaben ersetzen.
 * Die Texte in LegalModal.tsx sind eine Vorlage und keine Rechtsberatung.
 */
export const LEGAL = {
  /** Vor- und Nachname (natürliche Person) oder Firmenname inkl. Rechtsform. */
  operatorName: '[Vor- und Nachname / Firmenname]',
  /** Ladungsfähige Anschrift (kein Postfach). */
  streetAddress: '[Straße und Hausnummer]',
  postalCity: '[PLZ Ort, Deutschland]',
  /** Schnelle elektronische Kontaktaufnahme (§ 5 Abs. 1 Nr. 2 DDG). */
  email: '[kontakt@beispiel.de]',
  /** Zweiter Kontaktweg: Telefonnummer oder Kontaktformular/-link. */
  phoneOrContact: '[Telefonnummer oder Kontaktlink]',
  /** Öffentliche Adresse des Spiels (Vercel). */
  projectUrl: 'https://cleanmaster-okean0807.vercel.app',
  /** Stand der Texte. */
  lastUpdated: 'Dezember 2026',
} as const;

/** true, solange noch Platzhalter in eckigen Klammern stehen (Hinweis im Modal). */
export const legalIncomplete = (): boolean => [LEGAL.operatorName, LEGAL.streetAddress, LEGAL.postalCity, LEGAL.email, LEGAL.phoneOrContact].some((v) => /^\[.*\]$/.test(v));
