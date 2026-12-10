/**
 * v1.33: Zentrale Erklärtexte für Tap-to-Explain. `explainBadge(label)` liefert zu Badge-Beschriftungen (Emoji + Text) eine kurze
 * Erklärung (Titel + 1–2 Sätze). Rein, ohne Spielzustand – `Badge` nutzt es als Rückfall, wenn kein eigenes `title` gesetzt ist.
 */
export interface Explain { title: string; text: string }
const E = (title: string, text: string): Explain => ({ title, text });
const clean = (s: string) => s.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}️‍●▮▲▼✓✗○✚]/gu, '').replace(/\s+/g, ' ').trim();

const RULES: [RegExp, (m: RegExpMatchArray) => Explain][] = [
  [/^neu$/i, () => E('Neu', 'Frisch eingetroffen – du hast es noch nicht bearbeitet.')],
  [/einzelg[aä]nger/i, () => E('Einzelgänger', 'Arbeitet allein am besten (Qualität +1). In großen Teams bremst die Person die Eingespieltheit.')],
  [/n[oö]rgler/i, () => E('Nörgler', 'Drückt die Stimmung im Team und bremst die Eingespieltheit – ein Teamleiter fängt einen Teil davon auf.')],
  [/leiter fehlt/i, () => E('Teamleiter fehlt', 'Ab 3 Personen braucht ein Team eine Leitung: sonst Dauer +4 % und Qualität −1,5.')],
  [/komplett/i, () => E('Komplett', 'Alles Nötige für die nächsten Einsätze ist eingepackt.')],
  [/in der krise/i, () => E('In der Krise', 'Die Firma steht finanziell schlecht: wirft Aufträge ab, kann übernommen werden oder pleitegehen.')],
  [/[uü]bernommen/i, () => E('Übernommen', 'Diese Firma wurde von einem anderen Betrieb gekauft und ist nicht mehr selbständig am Markt.')],
  [/insolvent/i, () => E('Insolvent', 'Die Firma ist zahlungsunfähig und tritt nicht mehr am Markt auf.')],
  [/w[aä]chst/i, () => E('Wächst', 'Die Firma stellt ein und nimmt mehr Aufträge an – größere Konkurrenz in ihrem Stadtteil.')],
  [/in besitz/i, () => E('In Besitz', 'Gehört bereits dir.')],
  [/eco-zertifiziert|^öko$|^eco$/i, () => E('Eco', 'Umweltfreundliches Produkt/Verfahren – erfüllt Eco-Pflichten bei Ausschreibungen.')],
  [/rki/i, () => E('RKI-Desinfektion', 'Desinfektion nach RKI-Liste für Praxen/Kliniken. Nur mit Zertifikat RKI und passender Chemie erlaubt.')],
  [/allergenarm/i, () => E('Allergenarm', 'Wenig Duft- und Reizstoffe – gut für Praxen und empfindliche Kunden.')],
  [/^leer$|fast leer/i, () => E('Vorrat', 'Der Vorrat reicht nicht mehr lange – rechtzeitig nachkaufen, sonst leidet die Qualität.')],
  [/^knapp$/i, () => E('Knapp', 'Der Vorrat ist knapp – bald nachkaufen.')],
  [/^defekt$/i, () => E('Defekt', 'Das Gerät ist kaputt und fällt aus, bis es repariert wird.')],
  [/nachkontrolle/i, () => E('Nachkontrolle', 'Die Behörde prüft nach einem Verstoß erneut – bei erneutem Verstoß wird es teurer.')],
  [/vorbereitet/i, () => E('Vorbereitet', 'Du hast dich auf die Kontrolle vorbereitet: Bußgeld −40 %.')],
  [/abwesend|im einsatz|eingeteilt/i, (m) => E(m[0].replace(/^./, (c) => c.toUpperCase()), 'Status der Person: Wer abwesend ist, fällt für Einsätze aus; „eingeteilt“ heißt: hat Aufträge zugewiesen.')],
  [/getrennt/i, () => E('Getrennte Schichten', 'Die beiden Personen arbeiten nie zusammen – entschärft Konflikte, kostet aber Planungsfreiheit.')],
  [/gleiche schicht/i, () => E('Gleiche Schicht', 'Arbeiten zeitgleich – ihre Bindung/Reibung wirkt auf Tempo und Stimmung.')],
  [/abmahnung/i, () => E('Abmahnung', 'Schriftliche Rüge. Zwei wirksame Abmahnungen sind Voraussetzung für eine fristlose Kündigung.')],
  [/urlaubswunsch/i, () => E('Urlaubswunsch', 'Die Person möchte freie Tage – genehmigen oder ablehnen.')],
  [/gehaltswunsch/i, () => E('Gehaltswunsch', 'Die Person meldet, dass ihr Können mehr wert ist als ihr Lohn. Ablehnen kostet Treue und Moral.')],
  [/ohne crew|keine crew/i, () => E('Ohne Crew', 'Nicht in einer Kolonne eingeteilt. Einzelperson arbeitet allein.')],
  [/rampe|schwer|transporter/i, () => E('Fahrzeug-Eignung', 'Schwere Geräte und Wagen brauchen einen Kastenwagen oder Transporter (mit Rampe).')],
  [/fahrzeug nötig/i, () => E('Fahrzeug nötig', 'Dafür brauchst du einen Kastenwagen oder Transporter.')],
  [/im lager/i, () => E('Im Lager', 'Bereits vorrätig.')],
  [/installiert/i, () => E('Installiert', 'Diese Ausstattung ist schon eingebaut.')],
  [/gesperrt/i, () => E('Gesperrt', 'Produkt wegen Rückruf gesperrt – wird nicht verwendet.')],
  [/pausiert/i, () => E('Pausiert', 'Lieferung pausiert (z. B. nach mehreren Fehlversuchen).')],
  [/antibakteriell/i, () => E('Antibakteriell', 'Tuch/Material mit Wirkstoff: senkt das Risiko der Kreuzkontamination.')],
  [/schadensanf/i, () => E('Schadensanfällig', 'Dieses Mittel/Gerät greift empfindliche Oberflächen an – erhöht das Schadensrisiko.')],
  [/preis gebunden/i, () => E('Preisbindung', 'Der Stückpreis ist für 12 Wochen festgeschrieben – spart bei steigenden, kostet bei fallenden Preisen.')],
  [/verzug/i, () => E('Lieferverzug', 'Die Lieferung kam einige Tage später an. Es wurde nichts berechnet.')],
  [/mengenrabatt/i, () => E('Mengenrabatt', 'Je mehr Packungen du auf einmal kaufst, desto günstiger wird jede.')],
  [/aktion/i, () => E('Aktion', 'Befristeter Sonderpreis des Herstellers.')],
  [/^lauf beendet$/i, () => E('Lauf beendet', 'Dieses Spiel ist zu Ende (Verkauf, Pleite oder Karriere-Finale).')],
  [/ne?uer? (hersteller)|^💡?\s*neu$/i, () => E('Neu', 'Neu am Markt.')],
  [/eigene reihenfolge/i, () => E('Eigene Reihenfolge', 'Du hast die Raum-Reihenfolge selbst festgelegt – sie bestimmt Hygiene und was bei Zeitmangel entfällt.')],
  [/keine zertifikate/i, () => E('Zertifikate', 'Für diesen Auftrag sind keine Nachweise nötig.')],
  [/^sla\b|sla \(/i, () => E('SLA', 'Service-Level: Rufbereitschaft für Notfälle (Option „Notdienst bereit“).')],
  [/eco-pflicht/i, () => E('Eco-Pflicht', 'Die Ausschreibung verlangt umweltfreundliche Mittel.')],
  [/zuschlag \+|tarifstufen|streiks bisher/i, () => E('Gewerkschaft', 'Tarifstufen erhöhen den Lohn, Streiks lassen Angestellte ausfallen.')],
  [/risiko (niedrig|mittel|hoch)/i, (m) => E(`Risiko ${m[1].toLowerCase()}`, 'Wie wahrscheinlich bei der Kontrolle ein Verstoß auffällt – abgeleitet aus deinem echten Zustand.')],
  [/kreuzrisiko|kreuz-?kontamination/i, () => E('Kreuzkontaminationsrisiko', 'Gefahr, Keime von einem schmutzigen Raum (WC) in einen sauberen (Küche) zu tragen. Farbige Tücher und Reihenfolge senken es.')],
  [/mikro-eingriffe|umplanungen/i, () => E('Eingriffe', 'Du darfst den Tag live steuern: Räume umordnen (kostet etwas Zeit) oder je Raum Tempo/Sorgfalt/Fokus wählen.')],
  [/^ø anfahrt|anfahrt/i, () => E('Anfahrt', 'Durchschnittliche Fahrzeit vom Firmensitz zum Objekt – bezahlt als Fahrtlohn plus Kraftstoff.')],
  [/slots/i, () => E('Slots', 'Platz im Rucksack oder Fahrzeug. Jeder Gegenstand belegt Slots und wiegt etwas.')],
  [/tempo ×/i, () => E('Tempo', 'Faktor auf die Arbeitszeit: unter 1 ist schneller.')],
  [/\bdb\b|leise/i, () => E('Lautstärke', 'Dezibel-Wert des Geräts – Kunden und Objekte haben Lärmgrenzen.')],
  [/ph /i, () => E('pH-Wert', 'Sauer, neutral oder alkalisch: falscher Reiniger auf der falschen Oberfläche verursacht Schäden.')],
  [/leasing|eigentum/i, (m) => E(m[0], 'Leasing: monatliche Rate, keine Anschaffung. Eigentum: gekauft, kein Monatsbeitrag.')],
  [/keine ust|ust ausgewiesen/i, () => E('Umsatzsteuer', 'Kleinunternehmer weisen keine USt aus (und ziehen keine Vorsteuer). Regelbesteuerung: 19 % ausgewiesen, Vorsteuer wird verrechnet.')],
  [/vorjahr/i, () => E('Steuerjahr', 'Umsatz des Vorjahres – entscheidet, ob du Kleinunternehmer bleiben darfst (Grenze 25.000 €).')],
  [/ka?tegorie|segment/i, () => E('Segment', 'Kundenart: Privat, Gewerbe, Praxis, Hausverwaltung …')],
  [/läuft aus/i, () => E('Vertrag läuft aus', 'Der Vertrag endet bald – verlängere ihn rechtzeitig.')],
  [/option\(en\)/i, () => E('Optionen', 'Zusatzleistungen im Vertrag (z. B. Notdienst bereit, Grundreinigung).')],
  [/hinweis(e)?$/i, () => E('Hinweise', 'Tipps aus deinem echten Zustand – kein Zufall.')],
  [/verbündet|rivale|neutral/i, (m) => E(m[0].replace(/^./, (c) => c.toUpperCase()), 'Haltung dieser Firma dir gegenüber – gute Beziehung bringt Partnerschaften, schlechte Preiskampf und Abwerbung.')],
  [/^klein$|^wachsend$|^etabliert$|^groß$/i, (m) => E(`Größe: ${m[0]}`, 'Größenstufe der Firma nach Mitarbeitern. Große Firmen werben häufiger Kunden ab.')],
  [/bindung/i, () => E('Bindung', 'Zwischenmenschliche Chemie zweier Personen: ab 40 gut für Tempo und Moral, unter −40 Reibung.')],
  [/hat das zertifikat/i, () => E('Zertifikat', 'Die Person erfüllt die Anforderung des Auftrags.')],
  [/(\d+) einsätze|ø qualität|zuletzt tag/i, () => E('Kundenverlauf', 'Wie oft du hier gearbeitet hast, mit welcher Durchschnittsqualität und wann zuletzt.')],
  [/buchungen/i, () => E('Buchungen', 'Anzahl der Journal-Einträge im gewählten Zeitraum.')],
  [/gespart|verloren/i, () => E('Betrugs-Bilanz', 'Wie viel du durch richtige Entscheidungen gespart bzw. durch Betrug verloren hast.')],
  [/erm[uü]dung|zeit \d|qualit[aä]t \+|ermüdung/i, () => E('Inventar-Wirkung', 'Wirkung deines Inventars auf Dauer, Ermüdung, Kreuzkontamination und Qualität.')],
  [/^tag \d+|^bis tag|^endet tag|nächste lieferung|frist: tag|prüfung bis tag/i, () => E('Termin', 'Datum im Spielkalender („Tag 1“ = erster Tag).')],
  [/💶|€/i, () => E('Geld', 'Betrag in Euro (netto, wenn nicht anders angegeben).')],
];

/** Erklärung zu einer Badge-Beschriftung oder `null`, wenn nichts Sinnvolles bekannt ist. */
export function explainBadge(label: string): Explain | null {
  const raw = (label ?? '').trim(); if (!raw) return null;
  const txt = clean(raw);
  if (raw.includes('☣')) return E('Kreuzkontaminationsrisiko', 'Gefahr, Keime von einem schmutzigen Raum (WC) in einen sauberen (Küche) zu tragen. Farbige Tücher und Reihenfolge senken es.');
  for (const [re, f] of RULES) { const m = txt.match(re) ?? raw.match(re); if (m) return f(m); }
  return null;
}

/** Wetter/Jahreszeit (Kopfzeile/Dashboard). */
export const WEATHER_HELP: Record<string, Explain> = {
  SONNE: E('Sonne', 'Normales Arbeitswetter – keine Zuschläge.'),
  REGEN: E('Regen', 'Mehr Schmutz im Eingang, Außenarbeiten (Glas, Fassade) dauern länger.'),
  SCHNEE_FROST: E('Schnee/Frost', 'Längere Anfahrt, mehr Schmutz, Winterdienst-Aufträge möglich.'),
  STURM_GLAETTE: E('Sturm/Glätte', 'Gefährliche Anfahrt: längere Fahrzeit, höheres Unfall- und Ausfallrisiko.'),
};
export const SEASON_HELP: Record<string, Explain> = {
  FRUEHLING: E('Frühling', 'Pollen und Fensterputz-Saison: Glasreinigung gefragt, normaler Schmutz.'),
  SOMMER: E('Sommer', 'Viel Urlaub und Hitze: Ermüdung etwas höher, weniger Schmutz.'),
  HERBST: E('Herbst', 'Laub und Nässe tragen Schmutz in die Häuser: Treppenhäuser dauern länger.'),
  WINTER: E('Winter', 'Streusalz und Matsch: mehr Chemie und Zeit nötig, Krankheitswelle möglich.'),
};
