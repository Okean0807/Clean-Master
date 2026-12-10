import { Sprite, type SpriteName } from './Sprite';
import Tip from './Tip';
import type { Employee, JobOffer, ServiceType, PhGroup } from '../types/game';
import type { Loadout } from '../engine/loadout';
import { moodOf, type Mood } from '../engine/guide';
import { VEHICLE_CAP, slotsOf, usage, type Capacity } from '../engine/loadout';
import { FACE_OPTIONS, faceFrom, normalizeFace, type FaceSpec } from '../engine/people';
import type { FleetVehicle, MachineItem } from '../types/game';

/* ---------- Raum-Szenen (SVG) ---------- */
type Scene = 'stairs' | 'office' | 'home' | 'clinic' | 'glass' | 'floor' | 'snow' | 'facade' | 'hazard';
export const SCENE_OF: Record<ServiceType, Scene> = {
  TREPPENHAUS: 'stairs', UNTERHALT: 'office', HAUSHALT: 'home', WOHNUNGSEND: 'home', PRAXIS_RKI: 'clinic', NOTDIENST_BIO: 'hazard',
  GLAS: 'glass', FASSADE_SOLAR: 'facade', SONDER_BODEN: 'floor', TEPPICH_POLSTER: 'floor', BAUEND: 'floor', WINTERDIENST: 'snow',
};
const SCENE_NAME: Record<Scene, string> = { stairs: 'Treppenhaus', office: 'Büro', home: 'Wohnung', clinic: 'Praxis', glass: 'Glas', floor: 'Boden', snow: 'Winterdienst', facade: 'Fassade', hazard: 'Notdienst' };

export function RoomScene({ type, size = 56, className = '' }: { type: ServiceType; size?: number; className?: string }) {
  const sc = SCENE_OF[type] ?? 'office';
  return (
    <svg role="img" aria-label={SCENE_NAME[sc]} viewBox="0 0 64 48" width={size} height={size * 0.75} className={`shrink-0 rounded-lg ${className}`}>
      <rect width="64" height="48" rx="6" className="fill-slate-800" />
      <rect y="38" width="64" height="10" className="fill-slate-700" />
      {sc === 'stairs' && <g><path d="M8 38h10v-7h10v-7h10v-7h10v-7h8v28z" className="fill-slate-600" /><path d="M10 31l40-24" className="stroke-amber-400" strokeWidth="1.6" fill="none" /><circle cx="50" cy="12" r="2" className="fill-amber-300" /></g>}
      {sc === 'office' && <g><rect x="8" y="26" width="34" height="3" className="fill-amber-700" /><rect x="11" y="29" width="3" height="9" className="fill-amber-800" /><rect x="36" y="29" width="3" height="9" className="fill-amber-800" /><rect x="14" y="14" width="18" height="12" rx="1.5" className="fill-sky-900 stroke-slate-400" strokeWidth="1" /><rect x="21" y="26" width="4" height="3" className="fill-slate-400" /><rect x="46" y="8" width="12" height="18" className="fill-sky-950 stroke-slate-500" /><path d="M52 8v18M46 17h12" className="stroke-slate-500" strokeWidth=".8" /></g>}
      {sc === 'home' && <g><rect x="8" y="24" width="32" height="12" rx="3" className="fill-rose-800" /><rect x="8" y="19" width="32" height="8" rx="3" className="fill-rose-700" /><rect x="46" y="12" width="2" height="26" className="fill-slate-500" /><path d="M42 12h10l-3 7h-4z" className="fill-amber-300" /></g>}
      {sc === 'clinic' && <g><rect x="10" y="26" width="30" height="8" rx="2" className="fill-slate-300" /><rect x="10" y="34" width="3" height="4" className="fill-slate-400" /><rect x="37" y="34" width="3" height="4" className="fill-slate-400" /><rect x="46" y="8" width="14" height="14" rx="2" className="fill-emerald-700" /><path d="M53 11v8M49 15h8" className="stroke-white" strokeWidth="2.4" /></g>}
      {sc === 'glass' && <g><rect x="8" y="6" width="22" height="30" className="fill-sky-900 stroke-slate-400" /><rect x="34" y="6" width="22" height="30" className="fill-sky-900 stroke-slate-400" /><path d="M12 28l8-14M38 28l8-14" className="stroke-sky-300" strokeWidth="1.5" /><path d="M48 10l1.2 3 3 1.2-3 1.2L48 18.4l-1.2-3-3-1.2 3-1.2z" className="fill-white" /></g>}
      {sc === 'floor' && <g><path d="M0 38h64M0 43h64M16 38v10M32 38v10M48 38v10" className="stroke-slate-500" strokeWidth=".8" /><rect x="22" y="20" width="20" height="12" rx="3" className="fill-sky-700" /><rect x="38" y="12" width="3" height="14" className="fill-slate-400" /><circle cx="26" cy="35" r="3" className="fill-slate-300" /><circle cx="38" cy="35" r="3" className="fill-slate-300" /></g>}
      {sc === 'snow' && <g><path d="M32 6v28M20 12l24 16M44 12L20 28" className="stroke-sky-200" strokeWidth="2" strokeLinecap="round" /><rect x="8" y="34" width="48" height="4" className="fill-slate-100" /></g>}
      {sc === 'facade' && <g><rect x="12" y="8" width="28" height="30" className="fill-slate-600" />{[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={16 + c * 12} y={12 + r * 9} width="8" height="6" className="fill-sky-800" />))}<circle cx="52" cy="12" r="5" className="fill-amber-300" /></g>}
      {sc === 'hazard' && <g><path d="M32 6l20 32H12z" className="fill-amber-400 stroke-slate-900" strokeWidth="1.5" /><rect x="30.5" y="17" width="3" height="10" className="fill-slate-900" /><circle cx="32" cy="31" r="1.8" className="fill-slate-900" /></g>}
    </svg>
  );
}

/* ---------- Anforderungs-Piktogramme ---------- */
export function ReqIcons({ offer, ph }: { offer: Pick<JobOffer, 'requiresRki' | 'requiresEco' | 'requiresHeightCert' | 'maxNoiseDb' | 'serviceType' | 'isUrgentNotdienst'>; ph?: PhGroup }) {
  const items: { icon: string; label: string; tip: string; tone: string; short?: string }[] = [];
  if (offer.requiresRki) items.push({ icon: '🧬', label: '+ RKI', short: '+RKI', tip: 'Pflicht-Zertifikat für Praxen/Hygiene-Bereiche (RKI-Hygienerichtlinie). Ohne passendes Zertifikat darf die Person den Auftrag nicht übernehmen.', tone: 'amber' });
  if (offer.requiresRki || offer.serviceType === 'NOTDIENST_BIO') items.push({ icon: '🦺', label: 'PSA / Schutzausrüstung', tip: 'Schutzkleidung (Handschuhe, Weste, Maske) muss im Rucksack sein. Fehlt sie, verweigert die Person den Einsatz.', tone: 'amber' });
  if (offer.maxNoiseDb !== undefined) items.push({ icon: '🔊', label: `≤ ${offer.maxNoiseDb} dB`, short: `≤${offer.maxNoiseDb} dB`, tip: `Lärmgrenze des Objekts. Geräte, die lauter als ${offer.maxNoiseDb} dB sind, führen zu Beschwerden – leise Geräte oder Handarbeit wählen.`, tone: 'amber' });
  if (offer.requiresEco) items.push({ icon: '🌿', label: 'Eco-Pflicht', tip: 'Der Kunde schreibt umweltfreundliche Reiniger vor. Nur Chemie mit Eco-Siegel verwenden, sonst gibt es Abzüge und Beschwerden.', tone: 'green' });
  if (offer.requiresHeightCert) items.push({ icon: '🪜', label: 'Höhenschein', tip: 'Arbeiten in der Höhe (Glas/Fassade) brauchen das Höhenarbeits-Zertifikat und eine Leiter im Gepäck.', tone: 'amber' });
  if (offer.isUrgentNotdienst) items.push({ icon: '🚨', label: 'Notdienst', tip: 'Eilauftrag mit kurzer Frist und Zuschlag. Schnell reagieren, sonst verfällt die Anfrage.', tone: 'red' });
  if (ph) items.push({ icon: ph === 'SAUER' ? '🍋' : ph === 'ALKALISCH' ? '🧼' : '💧', label: `pH ${ph}`, tip: ph === 'SAUER' ? 'Saure Reiniger lösen Kalk und Urin­stein, greifen aber Marmor/Naturstein an. Nicht mit alkalischen mischen.' : ph === 'ALKALISCH' ? 'Alkalische Reiniger lösen Fett und Schmutz (Küche, Boden). Auf empfindlichen Oberflächen vorsichtig dosieren.' : 'Neutrale Reiniger sind schonend für fast alle Oberflächen, aber weniger kräftig gegen starke Verschmutzung.', tone: 'sky' });
  if (!items.length) return null;
  const C: Record<string, string> = { amber: 'bg-amber-950/60 ring-amber-800', green: 'bg-emerald-950/60 ring-emerald-800', red: 'bg-rose-950/60 ring-rose-800', sky: 'bg-sky-950/60 ring-sky-800' };
  return <span className="inline-flex flex-wrap gap-1" role="list" aria-label="Anforderungen">{items.map((i) => <Tip key={i.label} title={i.label} text={i.tip}><span role="listitem" aria-label={i.label} className={`inline-flex h-7 min-w-[28px] items-center justify-center gap-0.5 rounded-md px-1 text-base ring-1 ${C[i.tone]}`}>{i.icon}{i.short && <span className="text-[0.625rem] font-semibold">{i.short}</span>}</span></Tip>)}</span>;
}

/* ---------- pH-Skala und Lärm-Anzeige ---------- */
export function PhScale({ ph, value }: { ph?: PhGroup; value?: number }) {
  const v = value ?? (ph === 'SAUER' ? 3 : ph === 'ALKALISCH' ? 11 : 7);
  return (
    <svg role="img" aria-label={`pH-Skala, Wert ${v}`} viewBox="0 0 140 26" className="h-7 w-full max-w-[220px]">
      <defs><linearGradient id="phg" x1="0" x2="1"><stop offset="0" stopColor="#ef4444" /><stop offset=".5" stopColor="#22c55e" /><stop offset="1" stopColor="#3b82f6" /></linearGradient></defs>
      <rect x="2" y="8" width="136" height="8" rx="4" fill="url(#phg)" />
      <path d={`M${2 + (v / 14) * 136} 4l-4 -4h8z`} className="fill-slate-100" transform="translate(0 0)" /><circle cx={2 + (v / 14) * 136} cy="12" r="5" className="fill-slate-950 stroke-white" strokeWidth="1.5" />
      <text x="2" y="25" fontSize="6" className="fill-slate-400">0 sauer</text><text x="70" y="25" fontSize="6" textAnchor="middle" className="fill-slate-400">7</text><text x="138" y="25" fontSize="6" textAnchor="end" className="fill-slate-400">14 basisch</text>
    </svg>
  );
}
export function NoiseGauge({ db, limit }: { db: number; limit?: number }) {
  const w = Math.min(100, (db / 100) * 100); const over = limit !== undefined && db > limit;
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`${db} dB${limit !== undefined ? `, Grenze ${limit} dB` : ''}`}>
      <span aria-hidden>🔊</span>
      <div className="relative h-2 w-20 overflow-hidden rounded-full bg-slate-800"><div className={`h-full ${over || db > 78 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${w}%` }} />{limit !== undefined && <i className="absolute inset-y-0 w-0.5 bg-rose-400" style={{ left: `${limit}%` }} />}</div>
      <span className="text-[0.6875rem] text-slate-300">{db ? `${db} dB` : 'lautlos'}</span>
    </div>
  );
}
const SECTOR_ICON: [RegExp, string][] = [[/treppen/i, '🪜'], [/büro|buero|unterhalt/i, '🖥'], [/praxis|klinik|medizin|rki|pflege/i, '🏥'], [/wohn|haushalt/i, '🏠'], [/glas|fenster/i, '🪟'], [/boden|parkett|stein|fliese/i, '🟫'], [/gastro|küche|kueche|restaurant/i, '🍽'], [/industrie|halle|bau/i, '🏭'], [/fassade|solar/i, '☀️'], [/teppich|polster/i, '🛋']];
export const SectorChip = ({ text }: { text: string }) => <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-sky-950/50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-sky-200 ring-1 ring-inset ring-sky-800"><span aria-hidden>{sectorIcon(text)}</span><span className="min-w-0">{text}</span></span>;
export const sectorIcon = (t: string) => SECTOR_ICON.find(([r]) => r.test(t))?.[1] ?? '📍';

/* ---------- Avatar ---------- */
const MOOD_TEXT: Record<Mood, string> = { FIT: 'fit', GLUECKLICH: 'gut gelaunt', MUEDE: 'müde', UEBERLASTET: 'überlastet', FRUSTRIERT: 'frustriert' };
const TRAIT_BADGE: Partial<Record<Employee['traits'][number], string>> = { MORGENMUFFEL: '😴', SCHLAMPIG: '🧻', CHEMIESKEPTIKER: '🧪', RUECKENPROBLEME: '🦴', EINZELGAENGER: '🚪', GERUCHSEMPFINDLICH: '👃', TECHNIK_MUFFEL: '🔌', QUATSCHTASSE: '💬', SCHLUESSEL_SCHUSSEL: '🔑', NOERGELER: '💢' };
/** SVG-Gesicht (v1.8): Gesicht aus `FaceSpec` (Seed = Name/ID oder gespeichert), Ausdruck folgt Erschöpfung/Moral; nur enthüllte negative Eigenschaften erscheinen als Plakette. */
export function Avatar({ role, name, exhaustion = 0, morale = 70, revealed = [], size = 44, neutral = false, face, age, seed }: { role?: SpriteName; name: string; exhaustion?: number; morale?: number; revealed?: Employee['traits']; size?: number; neutral?: boolean; face?: FaceSpec | null; age?: number; seed?: string }) {
  const f = face ? normalizeFace(face, seed ?? name, age) : faceFrom(seed ?? name, age ?? 35);
  const skin = FACE_OPTIONS.skin[f.skin], hair = FACE_OPTIONS.hairColor[f.hairColor], outfit = FACE_OPTIONS.outfit[f.outfit];
  const mood: Mood = neutral ? 'FIT' : moodOf({ exhaustion, morale });
  const badge = revealed.map((t) => TRAIT_BADGE[t]).find(Boolean);
  if (role) {
    const ring = { FIT: '#34d399', GLUECKLICH: '#34d399', MUEDE: '#fbbf24', FRUSTRIERT: '#fb923c', UEBERLASTET: '#f43f5e' }[mood] ?? '#94a3b8';
    return (
      <span className="relative inline-block shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Avatar ${name}${neutral ? '' : `, ${MOOD_TEXT[mood]}`}`} title={neutral ? name : `${name}: ${MOOD_TEXT[mood]}`} data-role-sprite={role}>
        <Sprite name={role} size={size} />
        {!neutral && <span className="absolute bottom-0 left-0 h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: ring }} aria-hidden />}
        {badge && <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-slate-900 text-[0.625rem] ring-1 ring-rose-600">{badge}</span>}
      </span>
    );
  }
  const rx = [10.5, 11.5, 12.5][f.head]; const my = 29;
  const mw = [5, 6, 4][f.mouth];
  const mouth = mood === 'GLUECKLICH' ? `M${20 - mw - 1} 28q${mw + 1} 6 ${2 * mw + 2} 0` : mood === 'FIT' ? `M${20 - mw} ${my}h${2 * mw}` : mood === 'MUEDE' ? `M${20 - mw} 30q${mw} -2 ${2 * mw} 0` : `M${20 - mw - 1} 31q${mw + 1} -5 ${2 * mw + 2} 0`;
  const ey = 21; const browTilt = mood === 'FRUSTRIERT' ? 2 : mood === 'UEBERLASTET' ? 1 : 0;
  const style = f.hairStyle;
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Avatar ${name}${neutral ? '' : `, ${MOOD_TEXT[mood]}`}`} title={neutral ? name : `${name}: ${MOOD_TEXT[mood]}`}>
      <svg viewBox="0 0 40 40" width={size} height={size} className="rounded-full bg-slate-800">
        <path d="M4 40q1-10 16-10t16 10z" fill={outfit} />
        <path d="M15 31l5 5 5-5" fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1.2" />
        {f.accessory === 3 && <rect x="24" y="34" width="6" height="3" rx=".6" fill="#f8fafc" />}
        {(style === 2 || style === 3) && <rect x={20 - rx - 2} y="12" width={2 * rx + 4} height="22" rx="9" fill={hair} />}
        {style === 3 && <circle cx="20" cy="6.5" r="4" fill={hair} />}
        <rect x="17.5" y="30" width="5" height="4" fill={skin} />
        <ellipse cx="20" cy="21" rx={rx} ry="12.2" fill={skin} />
        {f.beard === 2 && <path d={`M${20 - rx} 24q0 11 ${rx} 11t${rx} -11q-3 4 -${rx} 4t-${rx} -4z`} fill={hair} opacity=".92" />}
        {f.beard === 1 && <path d={`M${20 - rx + 1} 25q1 9 ${rx - 1} 9t${rx - 1} -9q-3 5 -${rx - 1} 5t-${rx - 1} -5z`} fill={hair} opacity=".35" />}
        {style === 0 && <path d={`M${20 - rx} 18q0-11 ${rx} -11t${rx} 11q-5-5 -${rx} -5t-${rx} 5z`} fill={hair} />}
        {style === 1 && <path d={`M${20 - rx} 19q-1-12 ${rx} -12t${rx + 1} 12q-1-6 -${rx - 4} -6q-6 0 -${rx + 4} 6z`} fill={hair} />}
        {(style === 2 || style === 3) && <path d={`M${20 - rx} 20q0-13 ${rx} -13t${rx} 13q-4-7 -${rx} -7t-${rx} 7z`} fill={hair} />}
        {style === 4 && <g fill={hair}>{[10, 14.5, 20, 25.5, 30].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 9 : 11} r="4" />)}</g>}
        {style === 6 && <g><path d={`M${20 - rx - 1} 15q0-9 ${rx + 1} -9t${rx + 1} 9z`} fill={outfit} /><rect x={20 - rx - 3} y="14" width={2 * rx + 6} height="2.4" rx="1" fill={outfit} /></g>}
        {f.accessory === 1 && <circle cx={20 - rx - 0.5} cy="25" r="1.1" fill="#fbbf24" />}
        {mood === 'UEBERLASTET' ? <><path d="M13 20l4 2M13 22l4-2M23 20l4 2M23 22l4-2" stroke="#1f1f1f" strokeWidth="1.2" /><circle cx="12" cy="27" r="2.2" fill="#f87171" opacity=".6" /><circle cx="28" cy="27" r="2.2" fill="#f87171" opacity=".6" /></> :
          mood === 'MUEDE' ? <><path d="M13 21h5M22 21h5" stroke="#1f1f1f" strokeWidth="1.4" strokeLinecap="round" /><path d="M13 23q2.5 2 5 0M22 23q2.5 2 5 0" stroke="#7c5a8a" strokeWidth=".8" fill="none" opacity=".6" /></> :
          mood === 'FRUSTRIERT' ? <><path d="M12 18l6 2M28 18l-6 2" stroke="#1f1f1f" strokeWidth="1.4" /><circle cx="16" cy="22" r="1.5" fill="#1f1f1f" /><circle cx="24" cy="22" r="1.5" fill="#1f1f1f" /></> :
          <>{f.eyes === 2 ? <><ellipse cx="16" cy={ey} rx="2.1" ry="1.2" fill="#1f1f1f" /><ellipse cx="24" cy={ey} rx="2.1" ry="1.2" fill="#1f1f1f" /></> : <><circle cx="16" cy={ey} r={f.eyes === 1 ? 1.9 : 1.5} fill="#1f1f1f" /><circle cx="24" cy={ey} r={f.eyes === 1 ? 1.9 : 1.5} fill="#1f1f1f" /></>}
            {f.eyes === 1 && <><circle cx="16.6" cy={ey - 0.6} r=".5" fill="#fff" /><circle cx="24.6" cy={ey - 0.6} r=".5" fill="#fff" /></>}
            <path d={`M13 ${17.5 - browTilt}h5M22 ${17.5 - browTilt}h5`} stroke={hair} strokeWidth={[1, 1.5, 0.8][f.brows]} strokeLinecap="round" opacity=".85" /></>}
        {f.glasses === 1 && <g fill="none" stroke="#334155" strokeWidth="1"><circle cx="16" cy={ey} r="3.4" /><circle cx="24" cy={ey} r="3.4" /><path d="M19.4 21h1.2" /></g>}
        {f.glasses === 2 && <g fill="none" stroke="#334155" strokeWidth="1"><rect x="12.6" y="18.6" width="6.8" height="5" rx="1" /><rect x="20.6" y="18.6" width="6.8" height="5" rx="1" /><path d="M19.4 21h1.2" /></g>}
        {f.age >= 50 && <path d="M12 23l-1.4.6M28 23l1.4.6" stroke="#6b4f3a" strokeWidth=".6" opacity=".6" />}
        {f.accessory === 2 && <g fill="none" stroke="#1e293b" strokeWidth="1.1"><path d={`M${20 - rx - 0.5} 20q0-13 ${rx + 0.5} -13t${rx + 0.5} 13`} /><path d={`M${20 + rx + 0.5} 20v6q0 2 -4 2`} /></g>}
        <path d={mouth} stroke={f.beard === 2 ? '#e2e8f0' : '#7a2e2e'} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        {(mood === 'MUEDE' || mood === 'UEBERLASTET') && <path d="M31 15q2 3 0 5q-2-2 0-5z" fill="#7dd3fc" />}
      </svg>
      {badge && <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-slate-900 text-[0.625rem] ring-1 ring-rose-600">{badge}</span>}
    </span>
  );
}

/* ---------- Rucksack und Fahrzeug ---------- */
export function BackpackSvg({ used, cap, missing = 0, size = 64 }: { used: number; cap: number; missing?: number; size?: number }) {
  const pct = Math.min(1, used / Math.max(1, cap));
  return (
    <svg role="img" aria-label={`Rucksack ${used} von ${cap} Slots${missing ? `, ${missing} fehlen` : ''}`} viewBox="0 0 48 56" width={size} height={size * 1.16}>
      <path d="M16 8q8-8 16 0" className="stroke-slate-500" strokeWidth="3" fill="none" />
      <rect x="6" y="10" width="36" height="42" rx="10" className="fill-slate-700 stroke-slate-500" strokeWidth="1.5" />
      <clipPath id="bpclip"><rect x="8" y="12" width="32" height="38" rx="8" /></clipPath>
      <rect x="8" y={12 + 38 * (1 - pct)} width="32" height={38 * pct} className={pct > 0.9 ? 'fill-amber-500/70' : 'fill-emerald-500/60'} clipPath="url(#bpclip)" />
      <rect x="14" y="26" width="20" height="12" rx="3" className="fill-slate-800 stroke-slate-500" /><path d="M24 26v12" className="stroke-slate-500" />
      {missing > 0 && <g><circle cx="38" cy="12" r="7" className="fill-rose-600" /><text x="38" y="15" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">{missing}</text></g>}
    </svg>
  );
}
export function VehicleSvg({ cls, fill = 0, size = 120, broken = false }: { cls: FleetVehicle['vehicleClass']; fill?: number; size?: number; broken?: boolean }) {
  const label = cls === 'KOMBI' ? 'Kombi' : cls === 'KASTENWAGEN' ? 'Caddy' : 'Transporter';
  const body = broken ? 'fill-rose-800' : 'fill-slate-600';
  return (
    <svg role="img" aria-label={`${label}, ${Math.round(fill * 100)} % beladen`} viewBox="0 0 120 54" width={size} height={size * 0.45}>
      {cls === 'KOMBI' && <path d="M6 38V28q0-3 3-4l14-3 12-10h38q4 0 6 3l10 10 10 3q4 1 4 5v6z" className={body} />}
      {cls === 'KASTENWAGEN' && <path d="M6 38V26q0-3 3-4l12-2 10-9h14v-1h58q3 0 3 3v25z" className={body} />}
      {cls === 'TRANSPORTER_RAMPE' && <g><path d="M6 38V24q0-3 3-4l10-1 8-9h20v28z" className={body} /><rect x="38" y="6" width="72" height="32" rx="3" className={body} /><path d="M110 38l8 6v-6z" className="fill-amber-500" /></g>}
      <clipPath id={`vc${cls}`}><rect x={cls === 'KOMBI' ? 36 : cls === 'KASTENWAGEN' ? 40 : 42} y="10" width="72" height="26" /></clipPath>
      <rect x={cls === 'KOMBI' ? 36 : cls === 'KASTENWAGEN' ? 40 : 42} y={10 + 26 * (1 - fill)} width="72" height={26 * fill} className="fill-emerald-400/50" clipPath={`url(#vc${cls})`} />
      <rect x="26" y="15" width="12" height="8" rx="1.5" className="fill-sky-200/70" />
      <circle cx="28" cy="40" r="8" className="fill-slate-900 stroke-slate-400" strokeWidth="2" /><circle cx="94" cy="40" r="8" className="fill-slate-900 stroke-slate-400" strokeWidth="2" />
    </svg>
  );
}
export const vehicleFill = (load: Loadout, cap: Capacity, ms: MachineItem[]) => Math.min(1, usage(load, ms).slots / Math.max(1, cap.slots));
export { VEHICLE_CAP, slotsOf };
