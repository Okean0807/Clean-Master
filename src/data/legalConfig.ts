/**
 * v1.41.1 (ClMa_052): Angaben des Betreibers für Impressum, Datenschutzerklärung und Feedback.
 * Die Texte in LegalModal.tsx sind eine Vorlage und keine Rechtsberatung.
 */
export const LEGAL = {
  operatorName: 'Juri Vollmer',
  streetAddress: 'Blumhardtstr. 23',
  postalCity: '30625 Hannover, Deutschland',
  email: 'jurivollmer84@gmail.com',
  telegramHandle: '@Juri_Vollmer',
  telegramUrl: 'https://t.me/Juri_Vollmer',
  feedbackEmail: 'jurivollmer84@gmail.com',
  /** Optional: später ein Formular-Link. */
  feedbackFormUrl: '',
  projectUrl: 'https://cleanmaster-okean0807.vercel.app',
  lastUpdated: 'Dezember 2026',
} as const;

/** true, solange noch Platzhalter in eckigen Klammern stehen. */
export const legalIncomplete = (): boolean => [LEGAL.operatorName, LEGAL.streetAddress, LEGAL.postalCity, LEGAL.email].some((v) => /^\[.*\]$/.test(v));
