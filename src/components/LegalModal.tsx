import { type ReactNode } from 'react';
import Dialog from './Dialog';
import { useT, useLang } from '../i18n';
import { useUiStore, type LegalTab } from '../store/useUiStore';
import { LEGAL, legalIncomplete } from '../data/legalConfig';

/** v1.41.1 (ClMa_052): Impressum (§ 5 DDG), Datenschutzerklärung (DSGVO), Hinweis & Haftungsausschluss. Rechtstext bleibt deutsch. */
export const LEGAL_TABS: { id: LegalTab; label: string; short: string }[] = [
  { id: 'impressum', label: 'Impressum', short: 'Impressum' },
  { id: 'datenschutz', label: 'Datenschutz', short: 'Datenschutz' },
  { id: 'hinweis', label: 'Hinweis', short: 'Hinweis' },
];

/** Kompakte Links „Impressum · Datenschutz · Hinweis“ (Titelbildschirm, Assistent). */
/** `hideFeedback`: ohne Feedback-Link (Titelbildschirm hat die schwebende Feedback-Pille). */
export function LegalLinks({ className = '', hideFeedback = false }: { className?: string; hideFeedback?: boolean }) {
  const t = useT(); const openLegal = useUiStore((s) => s.openLegal);
  return (
    <nav aria-label={t('Rechtliches')} className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-400 ${className}`} data-testid="legal-links">
      {LEGAL_TABS.map((x, i) => (
        <span key={x.id} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden>·</span>}
          <button type="button" className="underline-offset-2 hover:underline focus:underline" onClick={() => openLegal(x.id)} data-testid={`legal-link-${x.id}`}>{t(x.label)}</button>
        </span>
      ))}
      {!hideFeedback && <span className="flex items-center gap-2"><span aria-hidden>·</span><button type="button" className="font-semibold text-sky-400 underline-offset-2 hover:underline" onClick={() => useUiStore.getState().openFeedback()} data-testid="feedback-link">{t('Feedback / Fehler melden')}</button></span>}
    </nav>
  );
}

const TH = ({ k }: { k: string }) => { const t = useT(); return <>{t(k)}</>; };
const H = ({ children }: { children: ReactNode }) => <h3 className="mb-1 mt-4 font-semibold text-slate-100">{children}</h3>;
/** v1.66.1: kurze RU/EN-Erläuterung unter neuen deutschen Rechtsabschnitten (DE: nichts). */
const Note = ({ ru, en }: { ru: string; en: string }) => { const lang = useLang(); return lang === 'de' ? null : <p className="mt-1 text-xs italic text-sky-300/80">{lang === 'ru' ? ru : en}</p>; };
const Addr = () => (
  <address className="not-italic" data-testid="legal-address">
    {LEGAL.operatorName}<br />{LEGAL.streetAddress}<br />{LEGAL.postalCity}
  </address>
);

const Contact = () => (
  <p data-testid="legal-contact">E-Mail: <a className="text-sky-400 underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a><br />Telegram: <a className="text-sky-400 underline" href={LEGAL.telegramUrl} target="_blank" rel="noopener noreferrer">{LEGAL.telegramHandle}</a></p>
);

function Impressum() {
  return (
    <div data-testid="legal-impressum">
      <H>Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG)</H>
      <Addr />
      <H>Kontakt</H>
      <Contact />
      <H>Verantwortlich für den Inhalt (§ 18 Abs. 2 MStV)</H>
      <Addr />
      <H>Projekt</H>
      <p>„Clean-Master – Gebäudereinigung-Simulator“ ist ein kostenloses, nichtkommerzielles Browserspiel (Test-/Beta-Version) in der öffentlichen Beta-Phase. Es wird kein Entgelt verlangt und es werden keine Waren oder Dienstleistungen verkauft.</p>
      <p className="mt-1">Adresse des Angebots: {LEGAL.projectUrl}</p>
      <H><TH k="Audio, Musik & KI-Hinweis (Credits)" /></H>
      <p>Die Hintergrundmusik von Clean-Master besteht aus lokal gehosteten Instrumentalstücken, die mit KI-Unterstützung (Google Flow Music / Lyria) erzeugt und vom Betreiber für den Einsatz im Spiel ausgewählt und aufbereitet wurden. Kurze Soundeffekte (SFX) werden rein lokal im Browser über die Web Audio API erzeugt. Es wird keine GEMA-pflichtige Musik von Verwertungsgesellschaften eingesetzt. Alle Audioinhalte dienen derzeit ausschließlich dem kostenlosen öffentlichen Beta-Test.</p>
      <Note ru="Музыка в игре — инструментальные треки, созданные с помощью ИИ (Google Flow Music / Lyria), хостятся локально; звуковые эффекты генерируются в браузере (Web Audio API). Музыка, подлежащая GEMA, не используется; аудио — только для бесплатного публичного бета-теста." en="Game music is instrumental, created with AI assistance (Google Flow Music / Lyria) and hosted locally; sound effects are generated in the browser (Web Audio API). No GEMA-licensed music is used; all audio is for the free public beta test only." />
      <p className="mt-3" data-testid="legal-marken-hint"><b><TH k="Marken- & Inhalts-Hinweis" />:</b> Alle Firmen- und Produktnamen im Spiel sind fiktiv. <button type="button" className="text-left text-sky-400 underline" data-testid="legal-marken-link" onClick={() => { useUiStore.getState().openLegal('hinweis'); setTimeout(() => document.getElementById('legal-marken')?.scrollIntoView({ block: 'start' }), 60); }}><TH k="Mehr unter „Hinweis & Haftungsausschluss“" /></button></p>
      <Note ru="Все названия фирм и товаров в игре вымышлены." en="All company and product names in the game are fictional." />
      <H>Streitbeilegung</H>
      <p>Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      <H>Haftung für Links</H>
      <p>Dieses Angebot enthält keine redaktionell eingebundenen Links auf fremde Inhalte. Für verlinkte externe Seiten sind ausschließlich deren Betreiber verantwortlich.</p>
      <p className="mt-3 text-xs text-slate-500">Stand: {LEGAL.lastUpdated}</p>
    </div>
  );
}

function Datenschutz() {
  return (
    <div data-testid="legal-datenschutz">
      <H>1. Verantwortlicher</H>
      <p>Verantwortlich im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:</p>
      <Addr />
      <Contact />
      <H>2. Hosting und Server-Logfiles (Vercel)</H>
      <p>Dieses Spiel wird bei der Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf der Seite verarbeitet der Hosting-Anbieter technisch notwendige Verbindungsdaten in Server-Logfiles: IP-Adresse, Datum und Uhrzeit des Abrufs, abgerufene Datei, Browsertyp und -version, Betriebssystem sowie die übertragene Datenmenge. Die Verarbeitung ist erforderlich, um das Spiel auszuliefern und sicher zu betreiben (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO).</p>
      <p className="mt-1">Eine Übermittlung in die USA stützt sich auf den Angemessenheitsbeschluss zum EU-US Data Privacy Framework (sofern Vercel zertifiziert ist) bzw. auf Standardvertragsklauseln der EU-Kommission. Mit Vercel besteht ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO).</p>
      <H>3. Lokale Speicherung im Browser (localStorage)</H>
      <p>Das Spiel speichert Daten ausschließlich lokal in deinem Browser (localStorage), damit du weiterspielen kannst: Spielstände (Autosave und Slots), Einstellungen (Sprache, Schrift, Theme, Akzentfarbe, Spielhilfe), Ton-Einstellungen (cm_audio_v1: Stummschaltung, Musik- und SFX-Lautstärke), Spielgeschwindigkeit der Uhr, Größe des Ereignisprotokolls und die lokale Bestenliste (Hall of Fame). Diese Daten verlassen dein Gerät nicht, werden nicht an uns oder Dritte übertragen und enthalten keine Angaben zu deiner Person, sofern du keine eingibst. Du kannst sie jederzeit löschen: über „Neu beginnen“, über die Löschfunktion der Spielstände oder über die Browser-Einstellungen („Websitedaten löschen“).</p>
      <p className="mt-1">Optional: Wenn du in der Hall of Fame selbst eine Online-Adresse (HTTPS-Endpunkt) einträgst, werden Punktestand-Einträge an diesen von dir gewählten Dienst gesendet. Ohne eigene Eingabe findet keine Übertragung statt.</p>
      <H><TH k="Audio & Medien (kein externes Streaming)" /></H>
      <p>Alle Musikdateien (MP3) werden direkt von unserem eigenen Hosting (Vercel) ausgeliefert. Soundeffekte werden lokal im Browser über die Web Audio API erzeugt. Es erfolgen keine Anfragen an Server von Google oder anderen externen Diensten, und es werden keine Daten zur Audio-Nutzung an Dritte übertragen.</p>
      <Note ru="Все MP3 отдаются напрямую с нашего хостинга (Vercel), эффекты генерируются локально в браузере. Запросов к серверам Google и внешним сервисам нет, данные об использовании звука третьим лицам не передаются." en="All MP3 files are served directly from our own hosting (Vercel); effects are generated locally in the browser. No requests go to Google or other external services, and no audio-usage data is passed to third parties." />
      <H>4. Kontaktaufnahme (E-Mail / Telegram)</H>
      <p>Wenn du uns freiwillig per E-Mail oder über Telegram schreibst (z. B. über die Feedback-Funktion), verarbeiten wir die von dir übermittelten Angaben ausschließlich zur Bearbeitung deines Anliegens (Art. 6 Abs. 1 lit. b bzw. lit. f DSGVO). Die Daten werden nicht an Dritte weitergegeben und gelöscht, sobald dein Anliegen erledigt ist und keine Aufbewahrungspflichten bestehen. Bei Telegram gelten zusätzlich die Datenschutzbestimmungen des Telegram-Anbieters. Die Diagnose-Info enthält nur Version, Spieltag, Sprache, Theme und Bildschirmbreite – keine Personendaten.</p>
      <H>5. Cookies, Tracking, externe Dienste</H>
      <p>Wir setzen keine Cookies, keine Werbe- oder Analyse-Tools, kein Tracking und keine Social-Media-Plugins ein. Schriften und Skripte werden vom eigenen Server geladen (keine externen Schriftarten oder CDNs). Da keine einwilligungspflichtigen Cookies oder vergleichbaren Zugriffe auf dein Endgerät erfolgen, die nicht für den Dienst unbedingt erforderlich sind (§ 25 TDDDG), ist kein Cookie-Banner nötig.</p>
      <H>6. Deine Rechte</H>
      <ul className="list-disc space-y-0.5 pl-5">
        <li>Auskunft über die verarbeiteten Daten (Art. 15 DSGVO)</li>
        <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
        <li>Löschung (Art. 17 DSGVO)</li>
        <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
        <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
        <li>Widerspruch gegen die Verarbeitung (Art. 21 DSGVO)</li>
        <li>Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO), z. B. der Behörde an deinem Wohnort oder an unserem Sitz</li>
      </ul>
      <p className="mt-1">Wende dich dafür an die oben genannte Kontaktadresse.</p>
      <p className="mt-3 text-xs text-slate-500">Stand: {LEGAL.lastUpdated}</p>
    </div>
  );
}

function Hinweis() {
  return (
    <div data-testid="legal-hinweis">
      <H>Spiel, keine Beratung</H>
      <p>Clean-Master ist ein Simulationsspiel. Steuer-, Arbeits-, Tarif- und Hygieneregeln im Spiel (z. B. UStG/Kleinunternehmer, Mindestlohn, Minijob-Grenze, eAU und Entgeltfortzahlung, BG BAU, RKI-Hygieneanforderungen, Betriebsrat, Kündigungsfristen) sind vereinfachte Spielmodelle. Sie ersetzen keine Rechts-, Steuer-, Arbeitsschutz- oder sonstige Fachberatung. Für reale Entscheidungen wende dich an Steuerberatung, Rechtsberatung, Berufsgenossenschaft oder die zuständige Behörde.</p>
      <div id="legal-marken" data-testid="legal-marken">
        <H><TH k="Marken, Produktnamen & fiktive Unternehmen" /></H>
        <p>Alle Namen von Unternehmen, Marken, Produkten, Geräten, Fahrzeugen, Lieferanten, Konkurrenten, Kunden und Personen im Spiel sind frei erfunden. Ähnlichkeiten mit real existierenden Unternehmen, Marken oder Personen sind zufällig und nicht beabsichtigt. Es besteht keinerlei geschäftliche Verbindung, Kooperation oder Unterstützung durch reale Hersteller von Reinigungschemie, Reinigungstechnik oder Fahrzeugen.</p>
        <p className="mt-1">Real sind nur Orts-, Behörden-, Gesetzes-, Norm- und Nachweisbezeichnungen (z. B. RKI, VAH, HACCP, TRGS 510, DGUV, UStG, BetrVG, EU-Ecolabel). Sie dienen ausschließlich der spielerischen Darstellung, bedeuten keine Billigung durch die genannten Stellen und sind keine Rechts- oder Fachberatung. Chemie- und Gerätedaten (pH-Werte, Mischungen, Gefahren) sind Spielwerte und keine Anwendungsanleitung.</p>
        <p className="mt-1">Rechteinhaber, die ihre Rechte durch eine Bezeichnung berührt sehen, erreichen uns über die E-Mail-Adresse im Impressum. Wir prüfen jeden Hinweis zügig und ersetzen die betroffene Bezeichnung bei berechtigtem Anliegen.</p>
        <Note ru="Все названия компаний, брендов, товаров, техники, автомобилей, поставщиков, клиентов и персонажей в игре вымышлены; любые совпадения случайны. Связи с реальными производителями химии, техники и авто нет. Ссылки на законы и стандарты (RKI, TRGS 510, DGUV, UStG, BetrVG) носят игровой характер и не являются юридической консультацией. Правообладатели могут написать на e-mail из Impressum: быстро проверим и при обоснованной претензии заменим название." en="All company, brand, product, equipment, vehicle, supplier, customer and character names in the game are fictional; any resemblance is coincidental. There is no connection with real manufacturers of cleaning chemicals, machines or vehicles. References to laws and standards (RKI, TRGS 510, DGUV, UStG, BetrVG) are for gameplay only and are not legal advice. Rights holders can write to the e-mail in the Impressum: we check quickly and replace the name if the claim is justified." />
      </div>
      <H>Kartendaten (OpenStreetMap)</H>
      <p>Die lokalen Stadtkarten (Hannover, Hamburg, Berlin, München, Köln) beruhen auf vereinfachten, von Hand nachgezeichneten Umrissen, Straßen- und Gewässerverläufen nach Vorbild der Daten von © OpenStreetMap-Mitwirkende (Open Database License, ODbL). Sie liegen als Dateien auf unserem eigenen Hosting; es werden keine Karten-Server Dritter kontaktiert. Stadtteil- und Umland-Namen sind reale Ortsnamen, die zugewiesenen Einkommensklassen, Kunden und Adressen sind jedoch rein fiktive Spielwerte und keine Aussage über reale Stadtteile oder deren Bewohner.</p>
      <Note ru="Локальные карты городов — упрощённая прорисовка по образцу данных © участников OpenStreetMap (ODbL), лежат на нашем хостинге, сторонние серверы карт не запрашиваются. Классы дохода, клиенты и адреса вымышлены и не характеризуют реальные районы." en="Local city maps are simplified, hand-drawn outlines modelled on © OpenStreetMap contributors data (ODbL), served from our own hosting – no third-party map servers. Income classes, customers and addresses are fictional game values, not statements about real districts." />
      <H><TH k="Hinweis zu Audio- & KI-Inhalten" /></H>
      <p>Die Musik im Spiel wurde mit KI-Unterstützung erzeugt; wir legen Wert auf Transparenz. Sollte dennoch ein Audioinhalt Rechte Dritter berühren, genügt eine kurze Nachricht an die E-Mail-Adresse aus dem Impressum (Notice &amp; Takedown): Wir prüfen den Hinweis zügig und entfernen den betroffenen Inhalt bei berechtigtem Anliegen unverzüglich.</p>
      <Note ru="Музыка создана с помощью ИИ — мы прозрачны в этом. Если контент затрагивает права третьих лиц, напишите на e-mail из Impressum (Notice & Takedown): проверим быстро и при обоснованной претензии сразу удалим." en="The music was created with AI assistance and we are transparent about it. If any content touches third-party rights, write to the e-mail in the Impressum (notice & takedown): we check quickly and remove justified cases at once." />
      <H>Haftungsausschluss</H>
      <p>Das Spiel wird ohne Gewähr und im Beta-Zustand bereitgestellt; Fehler, Datenverlust bei Spielständen und Änderungen sind möglich. Die Haftung für leicht fahrlässige Pflichtverletzungen ist ausgeschlossen, soweit nicht Leben, Körper, Gesundheit, wesentliche Vertragspflichten oder zwingende gesetzliche Vorschriften betroffen sind. Sichere wichtige Spielstände über den JSON-Export.</p>
      <p className="mt-3 text-xs text-slate-500">Stand: {LEGAL.lastUpdated}</p>
    </div>
  );
}

const EXPLAIN: Record<'ru' | 'en', Record<LegalTab, string>> = {
  ru: {
    impressum: 'Кратко: это обязательные выходные данные оператора по § 5 DDG (закон о цифровых услугах, заменил TMG). Юридический текст остаётся на немецком.',
    datenschutz: 'Кратко: хостинг Vercel (США) пишет серверные логи; сохранения и настройки лежат только в localStorage вашего браузера; cookie, аналитики и рекламы нет, баннер не нужен. Перечислены права по DSGVO. Звуковые настройки (cm_audio_v1) тоже хранятся локально.',
    hinweis: 'Кратко: игра — симуляция; налоги, право, тарифы и гигиена — упрощённые игровые модели, не консультация. Все названия вымышлены.',
  },
  en: {
    impressum: 'In short: the legally required operator details under § 5 DDG (Digital Services Act, replaces the TMG). The legal text stays in German.',
    datenschutz: 'In short: hosting by Vercel (USA) keeps server logs; saves and settings live only in your browser\'s localStorage; no cookies, analytics or ads, so no banner is needed. GDPR rights are listed.',
    hinweis: 'In short: this is a simulation game; tax, labour, tariff and hygiene rules are simplified game models, not advice. All names are fictional.',
  },
};

export default function LegalModal() {
  const t = useT(); const lang = useLang();
  const tab = useUiStore((s) => s.legal); const openLegal = useUiStore((s) => s.openLegal); const close = useUiStore((s) => s.closeLegal);
  if (!tab) return null;
  return (
    <Dialog title={t('Rechtliches')} onClose={close} wide>
      <div className="space-y-3 text-sm leading-relaxed text-slate-300" data-testid="legal-modal">
        <div role="tablist" aria-label={t('Rechtliches')} className="flex gap-1.5">
          {LEGAL_TABS.map((x) => (
            <button key={x.id} role="tab" aria-selected={tab === x.id} type="button" onClick={() => openLegal(x.id)} data-testid={`legal-tab-${x.id}`}
              className={`min-h-[2.5rem] flex-1 rounded-lg border px-2 py-1.5 text-xs font-semibold sm:text-sm ${tab === x.id ? 'border-sky-500 bg-sky-900/60 text-white' : 'border-slate-700 bg-slate-900/60 text-slate-300'}`}>{t(x.label)}</button>
          ))}
        </div>
        {lang !== 'de' && <p className="rounded-lg border border-sky-700/50 bg-sky-950/40 p-2 text-xs text-sky-200" data-testid="legal-explain">{EXPLAIN[lang][tab]}</p>}
        {legalIncomplete() && <p className="rounded-lg border border-amber-600/50 bg-amber-950/40 p-2 text-xs text-amber-200" data-testid="legal-incomplete">Hinweis für den Betreiber: Die Angaben in eckigen Klammern sind noch Platzhalter (src/data/legalConfig.ts).</p>}
        <div className="break-words">
          {tab === 'impressum' && <Impressum />}
          {tab === 'datenschutz' && <Datenschutz />}
          {tab === 'hinweis' && <Hinweis />}
        </div>
      </div>
    </Dialog>
  );
}
