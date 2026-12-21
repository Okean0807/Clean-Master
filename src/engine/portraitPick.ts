// v1.71: Porträt-Auswahl aus dem Katalog (48 Bilder): harte Filter (Geschlecht, Gruppe Firma/Kunde, Spezialrollen), Scoring
// (Alter → Rolle → Herkunft → Brille), Hash-Tiebreak. Eindeutigkeit über eine Firma-weite Registry (Sticky pro Schlüssel). Kein Spiel-RNG.
import { hashStr } from './rng';
import { genderOf, portraitOf, type PortraitInput, type PortraitRole } from './avatar';
import { PORTRAITS, PORTRAIT_BY_ID, type OriginHint, type PAge, type PortraitDef, type PortraitRoleTag } from '../data/portraitCatalog';

const SOLO_TAGS: readonly PortraitRoleTag[] = ['DISPO', 'KUNDE_MED'];
const ROLE_TAG: Record<PortraitRole, PortraitRoleTag> = { OWNER: 'FOUNDER', LEADER: 'TEAMLEITER', SKILLED: 'FACHKRAFT', NEWBIE: 'AZUBI', DISPATCH: 'DISPO', ACCOUNTING: 'BUCHHALTUNG', SALES: 'VERTRIEB' };
const CLIENT_TAGS: Record<string, PortraitRoleTag[]> = {
  COAT: ['KUNDE_MED'], VEST: ['KUNDE_IND'], JACKET: ['KUNDE_BIZ', 'KUNDE_LUXUS', 'KUNDE_HAUSVERWALTUNG'], SHIRT: ['KUNDE_BIZ', 'KUNDE_HAUSVERWALTUNG'], CASUAL: ['KUNDE_PRIVAT', 'KUNDE_GASTRO'], CLEANER: ['KUNDE_PRIVAT', 'KUNDE_BIZ'], HEADSET: ['KUNDE_BIZ'],
};
const isClientTag = (t: PortraitRoleTag) => t.startsWith('KUNDE_');
export const isClientInput = (i: Pick<PortraitInput, 'seed'>) => i.seed.startsWith('client:');

/** Herkunftsvermutung aus dem Namen (nur Optik-Hinweis, kein Spielwert). */
export function originOf(name: string): OriginHint {
  const n = name.replace(/^(fr\.?|hr\.?|frau|herr|dr\.?)\s+/i, '');
  if (/[öüşçğıÖÜŞÇĞİ]|\b(mehmet|ahmad|fatima|kemal|selin|ayşe|aylin|önder|ali|yilmaz|yılmaz|kaya|demir|şahin|öztürk|çelik|aydın)\b|(oğlu|oglu)\b/i.test(n)) return 'med_tr';
  if (/(ski|ska|ow|owa|ova|ov|enko|czyk|wicz|ić|ic)\b|\b(olga|ivan|tomasz|dragan|elena|marta|natalia|mirela|oleg|marek|katja|nowak|petrov)\b/i.test(n)) return 'east';
  return 'de';
}
const ageDist = (a: PAge, b: PAge) => Math.abs(['young', 'mid', 'senior'].indexOf(a) - ['young', 'mid', 'senior'].indexOf(b));

export interface PickWish { gender: 'M' | 'F'; age: PAge; tags: PortraitRoleTag[]; client: boolean; origin: OriginHint; glasses: boolean; key: string }
export function wishOf(i: PortraitInput): PickWish {
  const gender = genderOf(i.name, i.seed, i.gender, i.title); const spec = portraitOf(i); const client = isClientInput(i);
  const a = i.age ?? 35; const ag: PAge = a >= 50 ? 'senior' : a <= 26 ? 'young' : 'mid'; // young 18–26, mid 27–49, senior 50+
  let tags: PortraitRoleTag[];
  if (client) tags = CLIENT_TAGS[i.outfit ?? 'SHIRT'] ?? CLIENT_TAGS.SHIRT;
  else if (i.role) tags = [ROLE_TAG[i.role]];
  else tags = i.outfit === 'HEADSET' ? ['DISPO'] : i.outfit === 'SHIRT' ? ['BUCHHALTUNG', 'VERTRIEB'] : ['FACHKRAFT'];
  return { gender, age: ag, tags, client, origin: originOf(i.name), glasses: (i.face?.glasses ?? spec.glasses) > 0, key: i.seed };
}
/** Pool nach harten Filtern: Geschlecht, Gruppe (Firma ↔ Kunde), Spezialrollen (Headset nur Dispo, Arztkittel nur Kunde-Med). */
export function poolFor(w: PickWish): PortraitDef[] {
  return PORTRAITS.filter((p) => {
    if (p.gender !== w.gender) return false;
    const hasClient = p.roleTags.some(isClientTag), hasFirm = p.roleTags.some((t) => !isClientTag(t));
    if (w.client ? !hasClient : !hasFirm) return false;
    for (const solo of SOLO_TAGS) if (p.roleTags.length === 1 && p.roleTags[0] === solo && !w.tags.includes(solo)) return false;
    return true;
  });
}
export function scorePortrait(p: PortraitDef, w: PickWish): number {
  const ri = Math.min(...w.tags.map((t) => p.roleTags.indexOf(t)).filter((x) => x >= 0), 99);
  const role = ri === 99 ? 0 : ri === 0 ? 60 : 40;
  const age = [100, 40, 0][Math.min(2, ageDist(p.ageGroup, w.age))] ?? 0;
  return age + role + (p.originHint === w.origin ? 25 : w.origin !== 'de' && p.originHint === 'intl' ? 10 : 0) + (p.hasGlasses === w.glasses ? 12 : 0) + (hashStr(`${w.key}|${p.id}`) % 10);
}
/** Bester Treffer; bereits vergebene Porträts werden stark abgewertet (nur bei erschöpftem Pool doppelt). */
export function pickPortrait(i: PortraitInput, taken: ReadonlySet<string> = new Set()): PortraitDef {
  const w = wishOf(i); const pool = poolFor(w);
  const cand = pool.length ? pool : PORTRAITS.filter((p) => p.gender === w.gender);
  let best = cand[0], bs = -Infinity;
  for (const p of cand) { const s = scorePortrait(p, w) - (taken.has(p.id) ? 1000 : 0); if (s > bs) { bs = s; best = p; } }
  return best;
}

/* ---------- Registry (UI-Sitzung): Schlüssel → Porträt, eindeutig innerhalb der Firma ---------- */
const reg = new Map<string, string>();
const takenIds = (except?: string) => { const s = new Set<string>(); reg.forEach((v, k) => { if (k !== except) s.add(v); }); return s; };
const validFor = (i: PortraitInput, id: string | undefined) => { const p = id ? PORTRAIT_BY_ID[id] : undefined; return p && p.gender === wishOf(i).gender ? p : undefined; };
export function resetPortraitPool() { reg.clear(); }
export interface PoolItem extends PortraitInput { fixed?: string }
/** Weist allen aktiven Personen (Reihenfolge = Priorität) Porträts zu; verlassene Schlüssel geben ihr Gesicht frei. */
export function assignPortraits(items: readonly PoolItem[]): void {
  const live = new Set(items.map((x) => x.seed)); for (const k of [...reg.keys()]) if (!live.has(k)) reg.delete(k);
  const seen = new Set<string>();
  for (const it of items) { // 1) feste/sticky Zuordnungen zuerst reservieren
    const id = validFor(it, it.fixed ?? reg.get(it.seed))?.id;
    if (id && (it.fixed || !seen.has(id))) { reg.set(it.seed, id); seen.add(id); } else reg.delete(it.seed);
  }
  for (const it of items) if (!reg.has(it.seed)) { const p = pickPortrait(it, takenIds(it.seed)); reg.set(it.seed, p.id); }
}
/** Porträt einer Person (Registry, sonst lazy zugeteilt). `fixed` = vom Spieler gewählt. */
export function portraitFor(i: PortraitInput & { fixed?: string }): PortraitDef {
  const f = validFor(i, i.fixed); if (f) return f;
  const cur = validFor(i, reg.get(i.seed)); if (cur) return cur;
  const p = pickPortrait(i, takenIds(i.seed)); reg.set(i.seed, p.id); return p;
}
/** Passende Porträts zur Auswahl des Gründers/der Gründerin (nach Eignung sortiert). */
export function founderChoices(name: string, age = 34): PortraitDef[] {
  const w = wishOf({ seed: name, name, age, role: 'OWNER' });
  return poolFor(w).sort((a, b) => scorePortrait(b, w) - scorePortrait(a, w));
}
