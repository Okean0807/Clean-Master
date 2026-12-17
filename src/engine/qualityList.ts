/** v1.50: Qualitäts-Checkliste nach dem Einsatz – jeder Faktor mit Vorzeichen und Punkten. Rein (nur Eingaben → Liste). */
export type FactorState = 'PLUS' | 'MINUS' | 'OK';
export type FactorId = 'TIME' | 'CHEM' | 'COLORS' | 'SKILL' | 'FATIGUE' | 'ACCESS' | 'KEYS' | 'EVENTS';
export interface QualityFactor { id: FactorId; label: string; icon: string; state: FactorState; impact: number; note: string; fix?: string }

export interface QualityIn {
  missedMinutes: number; skippedShare: number; hours: number; budgetHours: number; avgQ: number; skippedQ: number;
  chemPenalty: number; ecoPenalty: number; rkiPenalty: number; reqPenalty: number; chemShort: boolean;
  crossShare: number; crossPenalty: number; damagedShare: number; damagePenalty: number; crossRooms: number; damagedRooms: number; clothsMissing: string[];
  skillQ: number; certQ: number; traitQ: number; mentorQ: number;
  exhaustion: number; fatiguePenalty: number;
  accessBad: string[]; accessOk: boolean; breakdownMin: number; noVehicle: boolean;
  keyForgotten: boolean; keyMissingNote: boolean; toolMissing: boolean;
}
const r1 = (n: number) => Math.round(n * 10) / 10;
const st = (v: number): FactorState => (v <= -0.5 ? 'MINUS' : v >= 0.5 ? 'PLUS' : 'OK');

export function buildChecklist(i: QualityIn): QualityFactor[] {
  const out: QualityFactor[] = [];
  const time = -i.skippedShare * Math.max(0, i.avgQ - i.skippedQ);
  out.push({ id: 'TIME', label: 'Zeit', icon: '⏱', impact: r1(time), state: st(time),
    note: i.missedMinutes > 0 ? `${i.missedMinutes} min fehlten (${i.hours.toFixed(1)} h nötig, ${i.budgetHours.toFixed(1)} h Budget) – Räume blieben ungereinigt.` : i.hours > i.budgetHours ? `Etwas über dem Budget (${i.hours.toFixed(1)} h / ${i.budgetHours.toFixed(1)} h), aber alles geschafft.` : 'Zeitbudget eingehalten.',
    fix: i.missedMinutes > 0 ? 'Ausgeruhte Person einteilen, zweite Person dazunehmen oder Reinigungszeit im Angebot erhöhen.' : undefined });
  const chem = -(i.chemPenalty + i.ecoPenalty + i.rkiPenalty + i.reqPenalty);
  out.push({ id: 'CHEM', label: 'Chemie & Ausstattung', icon: '🧪', impact: r1(chem), state: st(chem),
    note: i.chemShort ? 'Chemie reichte nicht (Lager/Gepäck).' : i.rkiPenalty ? 'Kein RKI-Desinfektionsmittel – Pflicht für diesen Auftrag.' : i.ecoPenalty ? 'Auftrag verlangt Öko-Mittel – es lief ein anderes.' : i.reqPenalty ? 'Pflicht-Ausstattung fehlt (Spezialgerät/-chemie).' : 'Mittel und Ausstattung passten.',
    fix: chem <= -0.5 ? 'Im Einkauf nachbestellen bzw. das passende Mittel/Gerät im Planer zuweisen.' : undefined });
  const col = -(i.crossShare * i.crossPenalty + i.damagedShare * i.damagePenalty);
  out.push({ id: 'COLORS', label: '4-Farben-System & Oberflächen', icon: '🎨', impact: r1(col), state: st(col),
    note: i.crossRooms ? `Kreuzkontamination in ${i.crossRooms} Raum/Räumen${i.clothsMissing.length ? ` (Tücher fehlten: ${i.clothsMissing.join(', ')})` : ''}.` : i.damagedRooms ? `Oberflächenschaden in ${i.damagedRooms} Raum/Räumen (pH/Gerät passte nicht).` : 'Farben getrennt, keine Schäden.',
    fix: col <= -0.5 ? 'Tuchsatz in allen 4 Farben vorhalten, Reihenfolge „sauber → schmutzig“, pH zur Oberfläche wählen.' : undefined });
  const sk = i.skillQ + i.certQ + i.traitQ + i.mentorQ;
  out.push({ id: 'SKILL', label: 'Erfahrung & Zertifikate', icon: '🎓', impact: r1(sk), state: st(sk),
    note: sk >= 0.5 ? 'Erfahrung/Zertifikat/Mentor heben die Qualität.' : sk <= -0.5 ? 'Schwächen der Person (Eigenschaft/Frust) drücken die Qualität.' : 'Keine besonderen Vor- oder Nachteile.',
    fix: sk <= -0.5 ? 'Passende Person einteilen oder Kurs/Mentor einplanen.' : undefined });
  const fat = -i.fatiguePenalty;
  out.push({ id: 'FATIGUE', label: 'Erschöpfung', icon: '😴', impact: r1(fat), state: i.exhaustion >= 60 ? 'MINUS' : st(fat),
    note: `Frische ${Math.round(100 - i.exhaustion)} % → ${fat < 0 ? `${r1(fat)} Punkte` : 'kein Abzug'}.`,
    fix: i.exhaustion >= 60 ? 'Pause/Urlaub geben oder Einsätze auf mehrere Personen verteilen.' : undefined });
  const accBad = i.accessBad.length > 0 || i.breakdownMin > 0 || i.noVehicle;
  out.push({ id: 'ACCESS', label: 'Anfahrt, Parken & Zugang', icon: '🚐', impact: accBad ? -(i.accessBad.length * 1.5 + (i.breakdownMin > 0 ? 1 : 0)) : 0, state: accBad ? 'MINUS' : 'OK',
    note: i.accessBad.length ? i.accessBad.join(' · ') : i.breakdownMin > 0 ? `Panne/Verspätung: +${i.breakdownMin} min.` : i.noVehicle ? 'Kein Fahrzeug – Anfahrt zu Fuß/ÖPNV.' : i.accessOk ? 'Zugang und Anfahrt waren unproblematisch.' : 'Anfahrt ohne Besonderheiten.',
    fix: accBad ? 'Zuverlässige Person mit Schlüssel einteilen, Fahrzeug warten, Puffer einplanen.' : undefined });
  const key = i.keyForgotten || i.toolMissing;
  out.push({ id: 'KEYS', label: 'Schlüssel & Gepäck', icon: '🔑', impact: key ? -2 : 0, state: key ? 'MINUS' : 'OK',
    note: i.keyForgotten ? 'Schlüssel vergessen – 45 min verloren.' : i.toolMissing ? 'Kleinwerkzeug fehlte – Improvisation kostete Zeit/Qualität.' : 'Schlüssel und Gepäck vollständig.',
    fix: key ? 'Rucksack automatisch packen lassen („Alles ergänzen“) und Schlüssel je Objekt einpacken.' : undefined });
  return out;
}

/** Ereignisse nach dem Einsatz (Beschwerde, Kontrolle, Hygiene-Vorfall) – wird nachträglich ergänzt. */
export function eventsFactor(notes: string[]): QualityFactor {
  return { id: 'EVENTS', label: 'Beschwerden & Ereignisse', icon: '📣', impact: notes.length ? -Math.min(6, notes.length * 3) : 0, state: notes.length ? 'MINUS' : 'OK',
    note: notes.length ? notes.join(' · ') : 'Keine Beschwerde, kein Vorfall.', fix: notes.length ? 'Beschwerde im Büro → Ereignisse beantworten; Ursache oben in der Liste beheben.' : undefined };
}
/** Der größte Abzug als Kurzfassung („was jetzt fixen?“). */
export function worstFactor(l: QualityFactor[] | undefined): QualityFactor | null {
  const m = (l ?? []).filter((x) => x.state === 'MINUS').sort((a, b) => a.impact - b.impact)[0];
  return m ?? null;
}
