/**
 * v1.55 Bereitschaft für Vorlagen-Aufträge: gleicht `ServiceTpl.must/rec` mit dem echten Bestand ab (Chemie-Tags, Maschinentypen inkl. Miete,
 * Inventar/PSA, Großmarkt-Artikel, Hubbühne). Rein, deterministisch. Folgen: Qualitätsabzug (`baseQuality`), Tempo (`visitHours`), Abgabe-Sperre.
 */
import type { JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import type { MarketTag } from '../data/catalogChemie';
import { CHEM_GROUPS } from '../data/catalogChemie';
import { MACHINE_TYPES } from '../data/catalogMachines';
import { CHEMICAL_CATALOG } from '../data/catalog';
import { TPL_BY_ID, type ServiceTpl, type TReq } from '../data/catalogServices';
import { hasReq, machineIsBase } from './serviceReq';

export type ReadyState = Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'> & Partial<Pick<GameData, 'bazaar' | 'day'>>;
export interface MarketGo { cat?: 'CHEM' | 'TOOL' | 'PSA' | 'MACHINE'; tag?: MarketTag; q?: string; tab?: 'catalog' | 'used'; gear?: string; /** Maschinentyp-ID (Gruppe im Großmarkt) */ group?: string }
export interface TplLine { kind: 'MUST' | 'REC'; have: boolean; label: string; icon: string; badge: string; go: MarketGo }
export const TAG_LABEL: Record<MarketTag, string> = { RKI: 'RKI-Desinfektion', HACCP: 'HACCP-Küchenchemie', OEKO: 'Öko-Chemie (Ecolabel)', BAU: 'Bau-Chemie', GLAS: 'Glasreiniger', SOLAR: 'Solar-/PV-Reiniger', BODEN: 'Boden-Pflegemittel', WINTER: 'Winter-/Salzentferner', TATORT: 'Bio-/Tatort-Desinfektion' };
const GEAR_LABEL: Record<string, string> = { HEAVYPSA: 'Schwerlast-PSA (Anzug + FFP3)', PSA: 'PSA', LADDER: 'Leiter', GUTTER: 'Absturzsicherung (PSAgA)', SQUEEGEE: 'Abzieher', HOUSEKEEP: 'Housekeeping-Set', EVENTSET: 'Event-Set', CLEANROOM: 'Reinraum-Set', ESD: 'ESD-Kit' };
const A_QUERY: Record<string, string> = { cart_rki: 'RKI', bag120: 'Müllsack', bag120p: 'Müllsack' };
const brandsOf = (tag: MarketTag): Set<string> => {
  const b = new Set(CHEM_GROUPS.filter((g) => g.tags.includes(tag)).map((g) => g.serves as string));
  if (tag === 'RKI') for (const c of CHEMICAL_CATALOG) if (c.disinfectionRki) b.add(c.id);
  if (tag === 'OEKO') for (const c of CHEMICAL_CATALOG) if (c.ecoCertified) b.add(c.id);
  return b;
};
const BRANDS: Partial<Record<MarketTag, Set<string>>> = {};
const brands = (tag: MarketTag) => (BRANDS[tag] ??= brandsOf(tag));
const ownsType = (s: ReadyState, type: string): boolean => {
  const t = MACHINE_TYPES.find((x) => x.id === type); if (!t) return false;
  return s.machines.some((m) => !m.brokenDown && (t.variants.some((v) => m.name.startsWith(v.name)) || machineIsBase(m, t.base)));
};
const ownsArticle = (s: ReadyState, id: string): boolean => !!s.bazaar && Object.entries(s.bazaar.stock).some(([k, n]) => n > 0 && k.replace(/^(tool|psa|hyg)_/, '').startsWith(`${id}_`));
export function haveReq(s: ReadyState, r: TReq): boolean {
  switch (r.k) {
    case 'C': return s.chemicals.some((c) => c.litersRemaining > 0.5 && brands(r.tag).has(c.brandId));
    case 'M': return ownsType(s, r.type);
    case 'G': return hasReq(s, { k: 'G', ids: r.ids });
    case 'A': return ownsArticle(s, r.id);
    case 'L': return !!s.bazaar && s.bazaar.liftUntil >= (s.day ?? 0);
  }
}
function lineOf(s: ReadyState, r: TReq, kind: 'MUST' | 'REC'): TplLine {
  const have = haveReq(s, r);
  switch (r.k) {
    case 'C': return { kind, have, label: TAG_LABEL[r.tag], icon: '🧴', badge: r.tag, go: { cat: 'CHEM', tag: r.tag } };
    case 'M': { const t = MACHINE_TYPES.find((x) => x.id === r.type); return { kind, have, label: t?.name ?? r.type, icon: t?.icon ?? '⚙️', badge: t?.id === 'osmose' ? 'Osmose' : (t?.name ?? r.type).split(' ')[0], go: { cat: 'MACHINE', tab: 'used', group: t?.id } }; }
    case 'G': return { kind, have, label: GEAR_LABEL[r.ids[0]] ?? r.ids[0], icon: '🦺', badge: r.ids[0] === 'HEAVYPSA' ? 'PSA' : r.ids[0], go: { gear: r.ids[0] } };
    case 'A': return { kind, have, label: r.label, icon: '🛒', badge: r.label.split(' ')[0], go: { cat: 'TOOL', q: A_QUERY[r.id] ?? r.label } };
    case 'L': return { kind, have, label: 'Hubarbeitsbühne (Tagesmiete)', icon: '🏗', badge: 'Hubbühne', go: { cat: 'MACHINE', tab: 'used' } };
  }
}
/** Kurz-Tags einer Vorlage für Filter/Badges (Chemie-Tag, Osmose, Hubbühne, PSA …). */
export const tplTags = (tpl: ServiceTpl): string[] => [...new Set([...tpl.must, ...tpl.rec].map((r) => (r.k === 'C' ? r.tag : r.k === 'M' ? (r.type === 'osmose' ? 'Osmose' : r.type === 'bausauger' ? 'Bausauger' : r.type === 'extraktion' ? 'Extraktion' : r.type === 'einscheibe' ? 'Einscheibe' : r.type === 'hd_heiss' || r.type === 'hd_kalt' ? 'Hochdruck' : r.type === 'ozon' ? 'Ozon' : '') : r.k === 'L' ? 'Hubbühne' : r.k === 'G' && (r.ids[0] === 'HEAVYPSA' || r.ids[0] === 'PSA') ? 'PSA' : '')).filter(Boolean))];
export const tplOf = (o: Pick<JobOffer, 'tpl'> | undefined | null): ServiceTpl | undefined => (o?.tpl ? TPL_BY_ID[o.tpl] : undefined);
export function tplLines(s: ReadyState, tpl: ServiceTpl): TplLine[] { return [...tpl.must.map((r) => lineOf(s, r, 'MUST')), ...tpl.rec.map((r) => lineOf(s, r, 'REC'))]; }
export const tplMissing = (s: ReadyState, tpl: ServiceTpl, kind: 'MUST' | 'REC' = 'MUST'): TplLine[] => tplLines(s, tpl).filter((l) => l.kind === kind && !l.have);
/** Qualitätsabzug je fehlender Pflichtposition der Vorlage (max. 20), 0 ohne Vorlage/Bestandsdaten. */
export const TPL_PENALTY = 10; export const TPL_CAP = 20;
export function tplPenalty(s: Partial<ReadyState>, o: Pick<JobOffer, 'tpl'>): number {
  const tpl = tplOf(o); if (!tpl || !s.machines || !s.chemicals) return 0;
  return Math.min(TPL_CAP, tplMissing(s as ReadyState, tpl).length * TPL_PENALTY);
}
/** Tempo: komplette Profil-Technik ×0,94 (schneller = mehr Marge), fehlende Pflicht-Maschine ×1,12 (Handarbeit); sonst 1. */
export function tplHours(s: Partial<ReadyState>, o: Pick<JobOffer, 'tpl'>): number {
  const tpl = tplOf(o); if (!tpl || !s.machines || !s.chemicals) return 1;
  const mach = [...tpl.must, ...tpl.rec].filter((r) => r.k === 'M' || r.k === 'L'); if (!mach.length) return 1;
  if (tpl.must.some((r) => (r.k === 'M' || r.k === 'L') && !haveReq(s as ReadyState, r))) return 1.12;
  return mach.every((r) => haveReq(s as ReadyState, r)) ? 0.94 : 1;
}
/** Abgabe-Sperre: strenge Vorlagen (RKI/PV/HACCP/Bau-Ausschreibung) ohne Pflichtausstattung. */
export function tplBlock(s: ReadyState, o: Pick<JobOffer, 'tpl'>): string | null {
  const tpl = tplOf(o); if (!tpl?.strict) return null; const miss = tplMissing(s, tpl); if (!miss.length) return null;
  return `Dieser Auftrag verlangt Nachweise: Es fehlt ${miss.map((m) => m.label).join(', ')}. Erst im Großmarkt besorgen, dann anbieten.`;
}
/** Bereitschaft in %: Pflicht gewichtet 2, empfohlen 1. */
export function tplReadiness(s: ReadyState, tpl: ServiceTpl): number {
  const ls = tplLines(s, tpl); if (!ls.length) return 100; const w = (l: TplLine) => (l.kind === 'MUST' ? 2 : 1);
  return Math.round((ls.filter((l) => l.have).reduce((a, l) => a + w(l), 0) / ls.reduce((a, l) => a + w(l), 0)) * 100);
}
