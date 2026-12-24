import { clientKind } from '../data/services2';
import { useState } from 'react';

/** v1.36: 3D-Sprites aus public/assets/ (per scripts/sliceSprites.py geschnitten). Fehlt eine Datei, erscheint das Ersatz-Emoji. */
export const SPRITE_NAMES = [
  'nav_buero', 'nav_kunden', 'nav_einkauf', 'nav_lager', 'nav_mitarbeiter', 'nav_stadtplan', 'nav_menue', 'hq_1_garage', 'hq_2_gewerbebox', 'hq_3_lagerhalle',
  'bldg_wohnhaus', 'bldg_buerogebaeude', 'bldg_arztpraxis', 'bldg_villa', 'bldg_industrie', 'bldg_treppenhaus', 'bldg_supermarkt', 'veh_kombi', 'veh_hochdachkombi', 'veh_grosstransporter', 'veh_pritsche',
  'mach_leiter', 'mach_einscheibe', 'mach_scheuersaug', 'mach_nasssauger', 'mach_extraktor', 'mach_osmose', 'mach_hochdruck', 'mach_reinigungswagen', 'chem_sauer', 'chem_neutral', 'chem_alkalisch', 'cloths_4farben', 'kit_rucksack',
  'avatar_inhaber', 'avatar_vorarbeiter', 'avatar_fachkraft', 'avatar_neuling', 'avatar_disposition', 'kasse', 'ruf', 'schluessel', 'vertrag', 'zertifikat', 'abmahnung',
] as const;
export type SpriteName = (typeof SPRITE_NAMES)[number];
export const spriteUrl = (n: SpriteName) => `/assets/${n}.webp`;

export function Sprite({ name, size = 32, alt = '', className = '', fallback, title }: { name: SpriteName; size?: number; alt?: string; className?: string; fallback?: string; title?: string }) {
  const [bad, setBad] = useState(false);
  if (bad) return <span aria-hidden={!alt} role={alt ? 'img' : undefined} aria-label={alt || undefined} style={{ fontSize: size * 0.75, lineHeight: 1 }}>{fallback ?? '•'}</span>;
  return <img src={spriteUrl(name)} alt={alt} title={title} width={size} height={size} loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} className={`sprite ${size <= 24 ? 'sprite-sm' : ''} ${className}`} style={{ width: size, height: size }} data-sprite={name} />;
}

/** Zuordnungen Spiel-Objekt → Sprite. */
export const SECTION_SPRITE: Record<string, SpriteName> = { buero: 'nav_buero', kunden: 'nav_kunden', einkauf: 'nav_einkauf', lager: 'nav_lager', leute: 'nav_mitarbeiter', stadt: 'nav_stadtplan', menue: 'nav_menue' };
export const HQ_SPRITE: Record<string, SpriteName> = { GARAGE: 'hq_1_garage', BOX: 'hq_2_gewerbebox', GEWERBE_BOX: 'hq_2_gewerbebox', HALLE: 'hq_3_lagerhalle', LAGERHALLE: 'hq_3_lagerhalle' };

/** Rolle → Avatar-Sprite (Inhaber, Vorarbeiter, Fachkraft, Neuling; Büro = Disposition). */
export function empSprite(e: { employmentType?: string; role?: string; shiftsWorked?: number }): SpriteName {
  if (e.employmentType === 'INHABER') return 'avatar_inhaber';
  if (e.role === 'FOREMAN') return 'avatar_vorarbeiter';
  if (e.role === 'SENIOR' || e.role === 'QUALITY' || (e.shiftsWorked ?? 0) >= 60) return 'avatar_fachkraft';
  return 'avatar_neuling';
}
export const CHEM_SPRITE = (ph: number): SpriteName => (ph < 6.5 ? 'chem_sauer' : ph > 7.5 ? 'chem_alkalisch' : 'chem_neutral');
export const MACHINE_SPRITES: [RegExp, SpriteName][] = [[/leiter/i, 'mach_leiter'], [/einscheiben|rotor|polier/i, 'mach_einscheibe'], [/scheuersaug|aufsitz|scrub/i, 'mach_scheuersaug'], [/extraktor|sprühextraktion|teppich/i, 'mach_extraktor'], [/nass|trockensauger|sauger|staub/i, 'mach_nasssauger'], [/osmose|reinwasser|glas/i, 'mach_osmose'], [/hochdruck|dampf/i, 'mach_hochdruck'], [/wagen|trolley/i, 'mach_reinigungswagen']];
export const machineSprite = (idOrName: string): SpriteName => MACHINE_SPRITES.find(([r]) => r.test(idOrName))?.[1] ?? 'mach_nasssauger';
export const vehicleSprite = (idOrName: string): SpriteName => (/transporter|rampe/i.test(idOrName) ? 'veh_grosstransporter' : /pritsche/i.test(idOrName) ? 'veh_pritsche' : /hochdach|kasten/i.test(idOrName) ? 'veh_hochdachkombi' : 'veh_kombi');
export const PH_GROUP_SPRITE: Record<string, SpriteName> = { SAUER: 'chem_sauer', NEUTRAL: 'chem_neutral', ALKALISCH: 'chem_alkalisch', BASISCH: 'chem_alkalisch' };
export const CLASS_SPRITE: Record<string, SpriteName> = { KOMBI: 'veh_kombi', KASTENWAGEN: 'veh_hochdachkombi', TRANSPORTER_RAMPE: 'veh_grosstransporter' };
export function VehicleImg({ cls, size = 64, broken = false }: { cls: string; size?: number; broken?: boolean }) { return <span className={broken ? 'opacity-60 grayscale' : ''}><Sprite name={CLASS_SPRITE[cls] ?? 'veh_kombi'} size={size} /></span>; }

/** Gebäude-Sprite je Leistungsart (Haushalt: Wohnhaus oder Villa nach ID-Hash). */
export function buildingSprite(serviceType: string, id = '', clientName?: string): SpriteName {
  const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  // v1.41: Gebäude nach Kundentyp (Wohnen, Büro, Klinik, Laden, Industrie), nicht nach Leistung
  if (clientName) switch (clientKind(clientName, serviceType)) {
    case 'WOHNEN': return serviceType === 'TREPPENHAUS' ? 'bldg_treppenhaus' : h % 2 ? 'bldg_villa' : 'bldg_wohnhaus';
    case 'KLINIK': return 'bldg_arztpraxis';
    case 'LADEN': return 'bldg_supermarkt';
    case 'INDUSTRIE': return 'bldg_industrie';
    default: return 'bldg_buerogebaeude';
  }
  switch (serviceType) {
    case 'HAUSHALT': return h % 2 ? 'bldg_villa' : 'bldg_wohnhaus';
    case 'TREPPENHAUS': return 'bldg_treppenhaus';
    case 'WOHNUNGSEND': return 'bldg_wohnhaus';
    case 'UNTERHALT': case 'GLAS': case 'FASSADE_SOLAR': return 'bldg_buerogebaeude';
    case 'PRAXIS_RKI': case 'NOTDIENST_BIO': return 'bldg_arztpraxis';
    case 'WINTERDIENST': return 'bldg_supermarkt';
    default: return 'bldg_industrie';
  }
}
