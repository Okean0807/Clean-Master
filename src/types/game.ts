export type ShiftType = 'FRUEH' | 'TAG' | 'SPAET';
export type WeatherType = 'SONNE' | 'REGEN' | 'SCHNEE_FROST' | 'STURM_GLAETTE';
export type SeasonType = 'FRUEHLING' | 'SOMMER' | 'HERBST' | 'WINTER';
export type ScenarioId = 'FREIES_SPIEL' | 'CASHFLOW_KRISE' | 'SPARSTART_1500' | 'KONZERN_AUFSTIEG';

export type HqPremiseType = 'HOMEOFFICE_GARAGE' | 'GEWERBE_BOX' | 'LAGERHALLE_BUERO';
export type HqUpgradeId =
  | 'SCHWERLASTREGALE'
  | 'GEFAHRSTOFF_DOSIER'
  | 'GEWERBE_WAESCHEREI'
  | 'SCHLUESSELTRESOR'
  | 'PAUSENRAUM_KAFFEE'
  | 'BESPRECHUNG_PC';

export interface HeadquartersState {
  hqDistrictId: string;
  premiseType: HqPremiseType;
  installedUpgrades: HqUpgradeId[];
}

export type DistrictClass = 'LUXUS' | 'GEHOBEN' | 'BUERGERLICH' | 'ARBEITER' | 'BRENNPUNKT';

export interface District {
  id: string;
  name: string;
  incomeClass: DistrictClass;
  priceMultiplier: number;
  complaintSensitivity: number;
  notdienstFrequency: number;
  /** v1.70.0 Zone der lokalen Stadtkarte (`public/maps`); ohne = fiktive Stadt. */
  zoneId?: string;
  /** v1.70.0 Umland-Gemeinde (nicht in `setup.districts`, sondern `setup.suburbs`). */
  suburb?: boolean;
}

export type CustomerSegment = 'PRIVAT' | 'KLEINGEWERBE' | 'HAUSVERWALTUNG' | 'MITTELSTAND' | 'GROSSKONZERN';
export type CustomerStatus = 'NEUKUNDE' | 'STAMMKUNDE' | 'VIP_PARTNER';
export type PricingPackageId = 'BASIS' | 'SKONTO' | 'FESTPREIS_KOMPLETT' | 'RAHMENVERTRAG' | 'NOTDIENST_EXPRESS';

export type ServiceType =
  | 'HAUSHALT'
  | 'TREPPENHAUS'
  | 'UNTERHALT'
  | 'GLAS'
  | 'PRAXIS_RKI'
  | 'BAUEND'
  | 'WOHNUNGSEND'
  | 'NOTDIENST_BIO'
  | 'SONDER_BODEN'
  | 'TEPPICH_POLSTER'
  | 'FASSADE_SOLAR'
  | 'WINTERDIENST'
  // v1.41: 17 neue Auftragsarten
  | 'TIEFGARAGE' | 'ROLLLADEN' | 'FERIENWOHNUNG' | 'MESSIE' | 'SUPERMARKT' | 'FITNESS' | 'AUTOHAUS' | 'KITA_SCHULE' | 'PFLEGEHEIM'
  | 'BEHOERDE' | 'GRAFFITI' | 'BRAND_WASSER' | 'SERVERRAUM' | 'REINRAUM' | 'EVENT_MESSE' | 'OEPNV' | 'DACHRINNE';

export type SurfaceType =
  | 'STANDARD_PVC'
  | 'MARMOR_NATURSTEIN'
  | 'PARKETT'
  | 'GLAS_METALL'
  | 'SANITAER_FLIESEN'
  | 'TEXTIL_POLSTER'
  | 'INDUSTRIEBETON';

/** v1.42: Soll-Besetzung der Kalkulation (ohne Namen). */
export interface BidPlan { persons: 1 | 2 | 3 | 4; skill: 'HELFER' | 'FACHKRAFT'; extra: 'NONE' | 'ROLLGERUEST' | 'HEBEBUEHNE'; pricingMode?: 'HOURLY' | 'PER_SQM' | 'FLAT' | 'PER_PARTY'; fixedNet?: number; /** v1.73.1: Stundensatz beim Abschluss (Bezug für spätere Preisänderungen des Festbetrags) */ fixedRate?: number; promisedHours?: number; onSiteHours?: number; pass?: PassFlags; passAmt?: PassAmt }
/** v1.46: Nebenkosten, die dem Kunden separat berechnet werden (Anfahrt, Kraftstoff, Material). */
export interface PassFlags { travel?: boolean; fuel?: boolean; chem?: boolean; /** v1.63: Einsatz-/Anfahrtspauschale bzw. Mindestauftragswert */ call?: boolean }
export interface PassAmt { travel: number; fuel: number; chem: number; call?: number }
export type PollutionLevel = 'LEICHT' | 'MITTEL' | 'STARK';

export type ChemicalBrandId =
  | 'KIEFER'
  | 'DR_SCHNUR'
  | 'BLITZCLEAN'
  | 'OEKOFROSCH'
  | 'BUZIL_PRO'
  | 'ECOLAB_MED'
  | 'DIVERSEY_MAX'
  | 'DREITURM_CLASSIC'
  | 'TANA_GREEN'
  | 'CHEMO_FORCE'
  // v1.41: Spezialchemie
  | 'GRAFFITI_EX' | 'OEL_RUSS' | 'AQUADES' | 'BIO_ENZYM' | 'ESD_SPEZIAL';

export type PhGroup = 'SAUER' | 'NEUTRAL' | 'ALKALISCH';

export interface ChemicalBrand {
  id: ChemicalBrandId;
  name: string;
  parodyOf: string;
  specialty: string;
  pricePer10L: number;
  dilutionRatio: number;
  phTypical: Record<PhGroup, number>;
  speedFactor: number;
  damageRiskModifier: number;
  ecoCertified: boolean;
  disinfectionRki: boolean;
  allergenFree: boolean;
  fragranceLevel: 'NEUTRAL' | 'FRISCH' | 'STARK_CHEMISCH';
  foamLevel: 'SCHAUMARM' | 'NORMAL' | 'AKTIVSCHAUM';
  reputationBonus: number;
  description: string;
}

export interface ChemicalStock {
  brandId: ChemicalBrandId;
  phGroup: PhGroup;
  litersRemaining: number;
}

export type MachineBrandId =
  | 'KERCHER'
  | 'NILSFISK'
  | 'NUMMY'
  | 'UNGAR'
  | 'HAKO_MAT'
  | 'TASKI_PRO'
  | 'VERMOP'
  | 'SPRUTZ_EX'
  | 'DRYMASTER' | 'CHEMOFORCE' | 'SCHNUR_TECH';

export type MachineClass = 'MANUAL' | 'CONSUMER' | 'COMMERCIAL' | 'INDUSTRIAL';
export type MachineCategory =
  | 'MANUAL_SYSTEM'
  | 'VACUUM'
  | 'SCRUBBER'
  | 'EXTRACTOR'
  | 'OSMOSE'
  | 'STEAM'
  | 'PRESSURE_WASHER'
  | 'SWEEPER' | 'HOT_PRESSURE' | 'WET_DRY' | 'DRYER' | 'OZONE' | 'HEPA' | 'FOAM';

export interface MachineItem {
  id: string;
  name: string;
  brand: MachineBrandId;
  parodyOf: string;
  machineClass: MachineClass;
  category: MachineCategory;
  price: number;
  speedFactor: number;
  noiseDb: number;
  batteryMinutes: number;
  weightKg: number;
  tankLiters: number;
  maintenanceCostMonthly: number;
  condition: number;
  brokenDown?: boolean;
  requiresTransporter: boolean;
  /** v1.41: kleinste Fahrzeugklasse, in die das Gerät passt (ohne Angabe: Kombi). */
  minVehicle?: 'KOMBI' | 'KASTENWAGEN' | 'TRANSPORTER_RAMPE';
  suitableServices: ServiceType[];
  description: string;
}

export type EmploymentType = 'INHABER' | 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT' | 'VORARBEITER';
export type CertificateType = 'BASIS' | 'RKI' | 'HOEHENARBEIT' | 'GRUNDREINIGUNG' | 'PSA_BIO' | 'CHEMIE' | 'MASCHINEN' | 'KUNDEN'
  /** v1.56 Kurskatalog */ | 'ERSTE_HILFE' | 'HACCP' | 'LEITER' | 'FARBEN4' | 'ERGONOMIE' | 'DESINFEKTOR' | 'REINRAUM' | 'BODEN' | 'GLAS_PROFI' | 'IPAF' | 'GRAFFITI' | 'FUEHRERSCHEIN_BE' | 'VORARBEITER' | 'OBJEKTLEITER' | 'ADA' | 'MEISTER';
/** v1.56: Beschäftigungsform über dem Vertragstyp (Werkstudent, Midijob, Azubi, Umschüler, Praktikant, Zeitarbeit). */
export type EmpForm = 'WERKSTUDENT' | 'AZUBI' | 'UMSCHUELER' | 'PRAKTIKANT' | 'ZEITARBEIT';
export type LanguageSkill = 'C2_MUTTERSPRACHE' | 'B2_GUT' | 'A2_BASIS' | 'KAUM_DEUTSCH';

export type EmployeeTrait =
  | 'PERFEKTIONIST'
  | 'FRUEHAUFSTEHER'
  | 'ANPACKER'
  | 'KUNDENLIEBLING'
  | 'ORGANISATIONSTALENT'
  | 'CHEMIE_PROFI'
  | 'MASCHINEN_FLUESSTERER'
  | 'STAHL_MAGEN'
  | 'NACHTEULE'
  | 'SPRINGER_MENTALITAET'
  | 'MORGENMUFFEL'
  | 'SCHLAMPIG'
  | 'CHEMIESKEPTIKER'
  | 'RUECKENPROBLEME'
  | 'EINZELGAENGER'
  | 'GERUCHSEMPFINDLICH'
  | 'TECHNIK_MUFFEL'
  | 'QUATSCHTASSE'
  | 'SCHLUESSEL_SCHUSSEL'
  | 'NOERGELER';

export interface EmployeeStats {
  tempo: number;
  sorgfalt: number;
  belastbarkeit: number;
  zuverlaessigkeit: number;
  chemieKompetenz: number;
  kundenumgang: number;
  technikAffinitaet: number;
  stressresistenz: number;
}

/** v1.20: Erfahrungsbereiche, Anlagen (0 gering, 1 solide, 2 hoch) und Rollen. */
export type SkillId = 'HYGIENE' | 'OFFICE' | 'GLASS' | 'DEEP' | 'LOGISTICS' | 'COMM';
export type Aptitude = 0 | 1 | 2;
export type StaffRole = 'SENIOR' | 'QUALITY' | 'FOREMAN' | 'MANAGER';
export interface SkillState {
  xp: Record<SkillId, number>;
  /** Anlage je Bereich (bestimmt Lerntempo und Obergrenze) – für die Person selbst verborgen, bis sie sich zeigt. */
  apt: Record<SkillId, Aptitude>;
  /** Bereiche, deren Anlage bereits erkannt ist. */
  seen: SkillId[];
  /** Fachprämie (€/h), die im aktuellen Stundenlohn bereits eingepreist ist. */
  paid: number;
}
export interface Employee {
  gender?: 'm' | 'f'; // v1.36.3: explizit, steuert das Porträt
  /** v1.43: Verknüpfung zum Stadt-Pool und frühere Stationen (bei Einstellung kopiert). */
  cityWorkerId?: string; history?: Array<{ firmName: string; months: number; reasonLeft: string }>;
  minijobWarnMonth?: number; // v1.29: Monat der letzten Minijob-Warnung
  id: string;
  name: string;
  age: number;
  backgroundStory: string;
  languageLevel: LanguageSkill;
  employmentType: EmploymentType;
  hourlyGross: number;
  hasDrivingLicense: boolean;
  hasOwnCar: boolean;
  hasFamily: boolean;
  childrenCount: number;
  familyNote: string;
  certificates: CertificateType[];
  stats: EmployeeStats;
  traits: EmployeeTrait[];
  revealedTraits: EmployeeTrait[];
  shiftsWorked: number;
  exhaustion: number;
  morale: number;
  loyalty: number;
  monthlyHoursWorked: number;
  monthlyEarningsGross: number;
  warningsCount: number;
  /** v1.10: angestauter Unmut (Überlastung, Stimmung, Treue) – Grundlage des Betriebsrat-Wunsches. */
  grievance?: number;
  /** v1.26 RPG: Frust durch ungenutztes Talent (0–100) und zuletzt genutzte Bereiche (Tag) */ frustration?: number; lastUse?: Partial<Record<SkillId, number>>; bloomed?: number;
  /** v1.20 */ skills?: SkillState;
  /** v1.20 Position (unabhängig vom Vertragstyp) */ role?: StaffRole;
  /** v1.20 Gehaltswunsch: seit Tag, neuer Lohn */ raiseWish?: { day: number; to: number };
  lastRaiseDay?: number;
  /** v1.52: letzte Karriere-Anfrage (Tag) – Abklingzeit */ careerAskDay?: number;
  /** v1.20 Vertragshistorie (Lohn-/Positionsänderungen) */ contractLog?: { day: number; text: string }[];
  /** v1.22 Anleitung: diese Person arbeitet unter der Anleitung von … (Mentor/Brigadier). */ mentorId?: string;
  /** v1.23 Personalakte & Maßnahmen */
  discipline?: { day: number; kind: 'ERMAHNUNG' | 'ABMAHNUNG' | 'FREISTELLUNG'; reason: string; valid: boolean }[];
  /** v1.30: laufende Betriebsrat-Anhörung (§ 102 BetrVG) vor einer Kündigung */ hearing?: { day: number; kind: 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS'; /** v1.34: Stellungnahme des Betriebsrats nach Ablauf der Frist */ opinion?: HearingOpinion };
  focusUntil?: number; suspendedFrom?: number; suspendedUntil?: number; leaveFrom?: number; leaveUntil?: number; sickFrom?: number; sickUntil?: number; leaveWish?: { day: number }; lastLeaveDay?: number;
  goal?: { skill: SkillId; start: number; until: number; xp0: number; target: number };
  pairWith?: { mentorId: string; until: number };
  homeOfferId?: string;
  perks?: { commuteNext?: number; voucherMonth?: number; gear?: boolean };
  /** v1.39: Art der Krankmeldung (Anzeige) */ sickKind?: 'KRANK' | 'KIND';
  /** v1.40: eAU-Fall (Kurzzeit/Standard/Langzeit), Beginn des Falls, geplante Folgebescheinigung (Tage), Anzahl Folgebescheinigungen, bezahlte Krankheitsstunden im Monat */ sickType?: 'KURZ' | 'STANDARD' | 'LANG'; sickCase?: number; sickExt?: number; sickFolge?: number; monthlySickHours?: number;
  /** v1.40: Arbeits-/Wegeunfall (BG BAU) */ accFrom?: number; accUntil?: number; accKind?: 'RUTSCH' | 'LEITER' | 'CHEMIE' | 'RUECKEN' | 'WEG'; accReport?: 'OPEN' | 'VERBANDBUCH' | 'BG' | 'LATE';
  hoursCap?: number; hoursCapMonth?: number; licensePending?: number;
  controls?: number[]; lastFeedback?: number; praisedDay?: number;
  leavesDay?: number; leaveKind?: 'ORDENTLICH' | 'PROBEZEIT' | 'AUFHEBUNG';
  /** v1.56 Tarif/Markt/Ausbildung */ lg?: number; form?: EmpForm; certExp?: Partial<Record<CertificateType, number>>; azubi?: { start: number; kind: 'AZUBI' | 'UMSCHUELER' | 'EQ'; t1?: boolean; t1Next?: number; eq?: boolean; school: number[]; praxisEnd?: number; pay: number; trainerId?: string }; tempDay?: number; subsidy?: { until: number; pct: number }; referral?: { due: number; amount: number }; noPoach?: boolean; geselle?: boolean; paidCourseDay?: number;
  /** v1.22 Gespräche (Tag) und einmalige Prämien im laufenden Monat */ lastTalk?: number; lastDeepTalk?: number; lastBonusDay?: number; monthlyBonus?: number;
}

export type RecruitmentChannel = 'KLEINANZEIGEN' | 'ARBEITSAGENTUR' | 'EMPFEHLUNG' | 'PORTAL' | 'HEADHUNTER';

export interface Applicant {
  id: string;
  name: string;
  gender?: 'm' | 'f';
  age: number;
  backgroundStory: string;
  languageLevel: LanguageSkill;
  desiredType: Exclude<EmploymentType, 'INHABER'>;
  desiredHourlyGross: number;
  hasDrivingLicense: boolean;
  hasOwnCar: boolean;
  hasFamily: boolean;
  childrenCount: number;
  familyNote: string;
  certificates: CertificateType[];
  resumeSummary: string;
  coverLetterHint: string;
  jobHopsLastYear: number;
  hiddenStats: EmployeeStats;
  hiddenTraits: EmployeeTrait[];
  visibleTraits: EmployeeTrait[];
  channel: RecruitmentChannel;
  createdDay: number;
  /** v1.7: Fachkraft, die durch Krise/Insolvenz einer Firma frei wurde. */
  fromFirm?: string;
  /** v1.43: Person aus dem Stadt-Pool (`GameData.cityWorkers`) + echte Arbeitsgeschichte. */
  cityWorkerId?: string;
  history?: Array<{ firmName: string; months: number; reasonLeft: string }>;
  qualLabel?: string;
  /** v1.56 */ track?: 'AZUBI' | 'UMSCHUELER' | 'EQ'; referral?: number; subsidyPct?: number; lg?: number; tierLabel?: string;
}

// Office Staff (Büropersonal)
export type OfficeRole = 'DISPOSITION' | 'BUCHHALTUNG' | 'VERTRIEB';

export interface OfficeEmployee {
  id: string;
  name: string;
  role: OfficeRole;
  monthlySalaryGross: number;
  efficiencyBonus: number;
  description: string;
}

// Marketing Campaigns in Büro-PC
export type MarketingChannel = 'RADIO' | 'NEWSPAPER' | 'ONLINE' | 'TV';

export interface MarketingCampaign {
  id: string;
  channel: MarketingChannel;
  title: string;
  weeklyCost: number;
  privatReachBonus: number;
  gewerbeReachBonus: number;
  extraOffersPerCycle: number;
  active: boolean;
}

// Car Dealerships & Fleet (Autohändler, Kauf & Leasing)
export interface FleetVehicle {
  id: string;
  dealerName: string;
  modelName: string;
  vehicleClass: 'KOMBI' | 'KASTENWAGEN' | 'TRANSPORTER_RAMPE';
  canCarryHeavyMachines: boolean;
  acquisitionType: 'BUY' | 'LEASE';
  buyPrice: number;
  monthlyLease: number;
  dailyFuel: number;
  condition: number;
  /** v1.8: Kennzeichen, Kilometerstand, Ausbaustufen (Regale, Ladeboden …), Kaufdatum (Tag). */
  plate?: string;
  mileageKm?: number;
  upgrades?: string[];
  boughtDay?: number;
  /** v1.53: gesperrt (Ausfall/Werkstatt) bis zu diesem Tag. */
  downUntil?: number;
}

export interface DealerOffer {
  id: string;
  dealerName: string;
  dealerTier: 'GEBRAUCHT' | 'NUTZFAHRZEUG' | 'LEASING_PRO';
  modelName: string;
  vehicleClass: FleetVehicle['vehicleClass'];
  canCarryHeavyMachines: boolean;
  buyPrice: number;
  monthlyLease: number;
  leaseDownPayment: number;
  dailyFuel: number;
  initialCondition: number;
  description: string;
  mileageKm?: number;
  /** v1.44: Händler-Aktion (Preis ist schon angewendet). */
  promo?: { kind: 'DISCOUNT' | 'LIQUIDATION' | 'OPENING' | 'BOOMING'; pct: number; basePrice: number; weeksLeft?: number };
  /** v1.43: Spezialposten aus einer Firmeninsolvenz (Preis bereits reduziert). */
  insolvency?: { firm: string; discountPct: number; expiresDay: number };
}

export interface FounderLifeState {
  monthlyPersonalDraw: number; // €1100 - €2400
  stressLevel: number; // 0 - 100
  familyHappiness: number; // 0 - 100
}

export interface JobOffer {
  id: string;
  /** v1.47: garantierter Einsteiger-Auftrag (kleine Wohnung, hohe Zuschlagschance zum Marktpreis) */
  starter?: true;
  /** v1.53: Saison-Nachfrage (Frühjahrsputz, Ferienzeit, Vorweihnachten). */
  seasonal?: true;
  /** v1.55: Auftragsvorlage (`SERVICE_TPLS`), Richtsatz €/Std. statt Basisrate und Zusatzauftrag zu einem Vertrag (Upsell). */
  tpl?: string; rateRef?: number; upsell?: string;
  /** v1.57: Herkunft aus einer Marketing-Kampagne (ROI-Zuordnung) */ mktSrc?: string; /** v1.57: Zuschlag-Bonus durch Empfehlung/Kampagne (0–0,3) */ mktBonus?: number;
  title: string;
  clientName: string;
  segment: CustomerSegment;
  serviceType: ServiceType;
  districtId: string;
  areaM2: number;
  surface: SurfaceType;
  pollution: PollutionLevel;
  requiredShift: ShiftType;
  frequencyPerWeek: number;
  isUrgentNotdienst: boolean;
  requiresEco: boolean;
  requiresRki: boolean;
  requiresHeightCert?: boolean;
  maxNoiseDb?: number;
  paymentTermDays: number;
  isSubcontractFromCorp?: boolean;
  /** v1.7: „heißer“ Auftrag, den eine Firma in Schwierigkeiten abgeben musste (weniger Konkurrenz). */
  hotFrom?: string;
  /** v1.43: Herkunft eines frei gewordenen Auftrags (Badge „Nachfolge nach Insolvenz“ / „Unzufrieden mit Voranbieter“). */
  origin?: 'INSOLVENCY' | 'UNHAPPY';
  /** v1.45: Geschäfts-Neueröffnung im Stadtteil. */ opening?: boolean;
  /** v1.45: Empfehlung aus diesem Stadtteil (Stadtteil-ID). */ recommendedFrom?: string;
  /** v1.45: Übergabereinigung eines schließenden Kunden. */ handover?: boolean;
  /** v1.8: gewählte Leistungsoptionen des Angebots (Checkliste). */
  options?: string[];
  /** v1.9: Reinigungsprotokoll (Tuch-/Zonenwechsel); undefined = STANDARD. */
  protocol?: 'STRIKT' | 'STANDARD' | 'SCHNELL';
  expiresInDays: number;
  /** v1.52: nach Absage erneut angeboten (nur einmal); vorheriger Satz/h – ohne Entgegenkommen bleibt der Kunde skeptisch */ retried?: boolean; retryPrev?: number;
}

export interface ActiveContract {
  id: string;
  offer: JobOffer;
  pricingPackage: PricingPackageId;
  agreedHourlyRateNet: number;
  estimatedHoursPerVisit: number;
  selectedBrand: ChemicalBrandId;
  selectedPh: PhGroup;
  assignedMachineId: string | null;
  /** v1.42: Kalkulationsvorgabe aus dem Angebot (Orientierung für die Disposition). */ plan?: BidPlan;
  assignedEmployeeId: string;
  /** v1.32: ganze Crew zugewiesen (Ausführende/r = assignedEmployeeId, Crew-Wirkung über Eingespieltheit) */ crewId?: string;
  scheduledDays: number[];
  /** v1.38: Einzelauftrag: geplanter Tag (undefined = nächster passender Slot). */ plannedDay?: number;
  /** v1.39: Einsatz an diesem Tag abgesagt (Zwischenfall) – wird übersprungen. */ skipDay?: number;
  /** v1.38: Tagesvertretung: Tag → Mitarbeiter-ID (Wochenplan bleibt unberührt). */ subs?: Record<number, string>;
  /** v1.52: Wochentags-Rotation: Wochentag (0 = Mo … 6 = So) → Mitarbeiter-ID; fehlt ein Tag, arbeitet die Stammkraft. */ rotation?: Record<number, string>;
  subcontractedToPartner: boolean;
  partnerCutPercent: number;
  /** Konkurrent, an den der Auftrag weitergegeben wird (Subunternehmer). */
  partnerId?: string;
  satisfaction: number;
  clientLoyalty: number;
  customerStatus: CustomerStatus;
  weeksActive: number;
  cleanVisitsStreak: number;
  hasKey: boolean;
  /** v1.9: Vertragsende (Tag) – danach Verlängerung/Auslauf. */
  endDay?: number;
  /** v1.9: Entscheidung bei fehlenden Tüchern für den nächsten Einsatz. */
  clothPlan?: 'WASCHEN' | 'NACHKAUFEN';
  /** v1.18: eigene Raum-Reihenfolge (Namen der Raumvorlagen); undefined = Standard (Prognose nach Priorität). */
  roomOrder?: string[];
  /** v1.21: Live-Umplanung der offenen Räume (nur dieser Einsatz) und Anzahl der Wechsel (je + Umdisponier-Zeit). */
  liveOrder?: string[];
  liveSwitch?: number;
  /** v1.28: Mikro-Eingriffe mitten im Raum (nur laufende Schicht). */
  /** v1.28: Ergebnis der Taschenlampen-Kontrollen dieses Objekts. */
  torch?: { pass: number; fail: number; lastDay: number };
  micro?: { room: string; mode: 'TEMPO' | 'CARE' | 'FOCUS' }[];
  /** v1.9: Verlängerung abgelehnt/gescheitert → läuft zum Vertragsende aus. */
  ending?: boolean;
  /** v1.9: Hygiene-Vorfälle im Schnellmodus (Gesundheitsamt). */
  hygieneMiss?: number;
  /** v1.11: Preisgleitklausel (% pro Jahr, quartalsweise anteilig) aus öffentlicher Neuausschreibung. */
  indexPct?: number;
  indexNextDay?: number;
  /** v1.45: Preisanpassung – letzte Anfrage (Tag), Gegenvorschlag, Verlauf. */
  lastPriceAsk?: number;
  priceCounter?: { pct: number; newRate: number; day: number; expiresDay: number };
  /** v1.51: Kündigungsgefahr bei dauerhaft niedriger Zufriedenheit (Frist, Rettungsversuche). */
  churn?: { since: number; expiresDay: number; tries: number };
  priceHistory?: { day: number; pct: number; outcome: 'ZUGESTIMMT' | 'GEGENVORSCHLAG' | 'ABGELEHNT' | 'ANGENOMMEN' | 'VERFALLEN'; oldRate: number; newRate: number }[];
}

export interface ZusatzauftragOffer {
  id: string;
  contractId: string;
  clientName: string;
  customerStatus: CustomerStatus;
  title: string;
  serviceType: ServiceType;
  areaM2: number;
  payoutNet: number;
  hoursNeeded: number;
  createdDay: number;
}

export interface PoachingAlert {
  id: string;
  contractId: string;
  clientName: string;
  competitorName: string;
  discountOfferedPercent: number;
  createdDay: number;
}

export interface PendingInvoice {
  id: string;
  /** v1.46: weiterberechnete Nebenkosten (in amountNet enthalten) */
  extras?: { key: 'travel' | 'fuel' | 'chem' | 'call'; label: string; amount: number }[];
  clientName: string;
  amountNet: number;
  vatAmount: number;
  dueDay: number;
  segment: CustomerSegment;
  /** v1.5 Buchhaltung: Einnahmeart der Rechnung. */
  cat?: 'RECHNUNG' | 'SOFORT' | 'NOTDIENST' | 'ZUSATZ' | 'B2B';
  /** v1.35 § 35a EStG: Aufteilung bei Privatkunden (Arbeitskosten absetzbar, Materialkosten nicht). */
  labor?: number; material?: number; s35a?: boolean;
  /** v1.62.4: Rechnungs-Aufschlüsselung Endpreis → Korrektur → Summe (netto, ohne Nebenkosten). */
  calc?: { promised: number; billed: number; partner?: number; deductionPct: number; extras: number; hoursPromised?: number; hoursBilled?: number };
}

export interface Complaint {
  id: string;
  contractId: string;
  clientName: string;
  employeeId: string;
  reason: string;
  severity: 'LEICHT' | 'WIEDERHOLT' | 'KRITISCH';
  invoiceDeductionPercent: number;
  createdDay: number;
}

export interface DialogueEvent {
  id: string;
  employeeId: string;
  employeeName: string;
  contractTitle: string;
  districtClass: DistrictClass;
  triggerType: 'EKEL_ANGST' | 'UEBERLASTUNG' | 'TEAM_KONFLIKT' | 'FAMILIE_NOTFALL';
  quoteText: string;
}

export interface AuthorityInspection {
  id: string;
  authority: 'ZOLL_SCHWARZARBEIT' | 'ORDNUNGSAMT' | 'GESUNDHEITSAMT_RKI';
  title: string;
  description: string;
  baseFine: number;
  createdDay: number;
}

export interface CompetitorFirm {
  id: string;
  name: string;
  tier: 'DUMPING' | 'SUB_PARTNER' | 'FAMILIENBETRIEB' | 'SPEZIALIST' | 'KONZERN';
  specialty: string;
  employeesCount: number;
  priceMultiplier: number;
  reputation: number;
  buyoutPrice: number;
  monthlyProfit: number;
  contractsCount: number;
  canActAsSubcontractor: boolean;
  subcontractorCutPercent: number;
  /** Dynamik: von welchem Konkurrenten übernommen (nicht mehr am Markt aktiv). */
  acquiredBy?: string;
  /** Dynamik: Groll gegen den Spieler (0–3) nach Preisunterbietung/Tender-Siegen. */
  grudge?: number;
}

export interface FounderSetup {
  /** v1.58: gewählte Prestige-Boni (nur Bankvertrauen wirkt auf die Startkasse) */ legacy?: string[];
  scenarioId: ScenarioId;
  companyName: string;
  founderName: string;
  hasAusbildung: boolean;
  /** v1.31: Start-Qualifikation (Meister/Geselle/ohne Ausbildung); fehlt in alten Ständen → aus hasAusbildung. */
  qualification?: 'MEISTER' | 'GESELLE' | 'OHNE';
  /** v1.35: Modus „Ganz Deutschland“ (Filialen früher möglich). */
  germanyMode?: boolean;
  hasExperience: boolean;
  capitalTier: 'SPARER' | 'MITTELWEG' | 'KREDIT';
  germanLevel: 'NATIVE' | 'B2_C1' | 'A2_B1';
  /** v1.37: Rechtsform (steuert taxStatus, Gründungskosten, Buchhaltung, Vertrauen Gewerbe). Fehlt in alten Ständen → aus taxStatus. */
  legalForm?: 'EU_KU' | 'EU_REGEL' | 'UG' | 'GMBH';
  taxStatus: 'KLEINUNTERNEHMER' | 'REGELBESTEUERUNG';
  hqDistrictId: string;
  hqPremiseType: HqPremiseType;
  /** Fahrzeug zum Start: ÖPNV (kein Auto), Privat-Kombi oder Gebraucht-Kombi (3.200 €). */
  transport?: 'OEPNV' | 'PRIVAT_KOMBI' | 'GEBRAUCHT_KOMBI';
  /** v1.8: gewähltes Gesicht des Gründers (optional). */
  face?: import('../engine/people').FaceSpec;
  /** Beim Start gekaufte Standort-Module. */
  hqUpgrades?: HqUpgradeId[];
  cityName: string;
  districts: District[];
  travelMatrix: Record<string, Record<string, number>>;
  /** v1.70.0 Kartenpaket (hannover|hamburg|berlin|muenchen|koeln); ohne = fiktive Stadt. */
  cityMapId?: string;
  /** v1.70.0 Umland (4 Gemeinden); `travelMatrix` enthält auch ihre Schlüssel. */
  suburbs?: District[];
}

export interface DailyLogEntry {
  day: number;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';
  text: string;
}

export interface TenderBid {
  competitorId: string;
  firmName: string;
  tier: CompetitorFirm['tier'] | 'PLAYER';
  hourlyRateNet: number;
  visitTotalNet: number;
  qualityScore: number;
  ecoScore: number;
  totalScore: number;
  disqualifiedDumping: boolean;
  note: string;
}

export interface ActiveTenderSession {
  plan?: BidPlan;
  offer: JobOffer;
  round: 1 | 2 | 3;
  isPublicTender: boolean;
  weighting: {
    priceWeight: number;
    qualityWeight: number;
    ecoWeight: number;
  };
  pricingPackage: PricingPackageId;
  playerHourlyRateNet: number;
  playerQualityBonusAdded: boolean;
  playerFreeDeepCleanAdded: boolean;
  brandId: ChemicalBrandId;
  phGroup: PhGroup;
  machineId: string | null;
  employeeId: string;
  scheduledDays: number[];
  asSubcontractor: boolean;
  partnerCutPercent: number;
  partnerId?: string;
  bids: TenderBid[];
  /** v1.8: Nachverhandlung nach Runde 3 (knapp unterlegen). */
  counter?: import('../engine/tenderCounter').TenderCounter;
  options?: string[];
}

export type ClothColor = 'ROT' | 'GELB' | 'BLAU' | 'GRUEN';

export interface ObjectRoom {
  id: string;
  name: string;
  areaM2: number;
  surface: SurfaceType;
  clothColor: ClothColor;
  progress: number;
  quality: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'SKIPPED_TIME_OUT' | 'DAMAGED';
  warningFlag?: string;
  /** Geplantes Zeitbudget des Raums in Minuten (Visualisierung). */
  minutes?: number;
  /** Wahrscheinlichkeit eines Zwischenfalls in diesem Raum (Schaden/Kreuzkontamination), 0–1. */
  riskPct?: number;
}

export interface LiveShiftPreview {
  contractId: string;
  contractTitle: string;
  clientName: string;
  districtName: string;
  employeeName: string;
  hasChemieSkeptiker: boolean;
  brandName: string;
  phGroup: PhGroup;
  totalMinutesBudget: number;
  /** Erwartete Gesamtqualität ohne Zwischenfall (Normalverlauf). */
  forecastQuality?: number;
  /** v1.4 Zeitbudget: benötigte Zeit vs. Budget (h), nicht schaffbare Minuten, Beschwerdechance (%) bei Zeitmangel. */
  neededHours?: number;
  budgetHours?: number;
  missedMinutes?: number;
  complaintRiskPct?: number;
  /** v1.27: Kit-Bonus auf dem Tourfahrzeug (Ermüdung/Geräteverschleiß, 1 = kein Bonus). */
  kitFatigueMult?: number;
  /** v1.28: Erschöpfungsfaktor aus Mikro-Eingriffen (1 = keine). */
  microFatigueMult?: number;
  /** v1.28: Objekt kann streng mit der Taschenlampe geprüft werden. */
  torchObject?: boolean;
  /** v1.34: Inventar auf dem Tourfahrzeug ist verschlissen (kein Bonus bis Wartung/Ersatz). */
  gearWorn?: string[];
  /** v1.34: Crew-Einsatz – Arbeitsstunden/Lohn je Person, Koordinationsfaktor, ausgeschlossene Mitglieder. */
  crew?: { members: { name: string; hours: number; wage: number }[]; coord: number; excluded: { name: string; why: string }[] };
  /** v1.33: Einsatz fällt voraussichtlich aus (Kurs, Abwesenheit, Erschöpfung ≥ 95) – Grund im Klartext. */
  outage?: string;
  /** v1.30: Inventar-Kategorien, die in dieser Schicht für diesen Einsatz fehlen (anderweitig im Einsatz) */
  gearLack?: string[];
  /** v1.29: heute (deterministisch) Taschenlampen-Kontrolle fällig */
  torchToday?: boolean;
  kitWearMult?: number;
  rooms: ObjectRoom[];
}

// ---- v0.9: Kundenstamm (Stammkunden-System) ----
export interface CustomerRecord {
  name: string;
  segment: CustomerSegment;
  status: CustomerStatus;
  jobsDone: number;
  avgQuality: number;
  lastJobDay: number;
}

/** v1.34: Stellungnahme des Betriebsrats zur geplanten Kündigung (§ 102 BetrVG): Zustimmung/keine Bedenken, Bedenken oder Widerspruch. */
export interface HearingOpinion { stance: 'ZUSTIMMUNG' | 'BEDENKEN' | 'WIDERSPRUCH'; score: number; day: number; reasons: { text: string; weight: number }[] }
