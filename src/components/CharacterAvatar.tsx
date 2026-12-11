import { useId } from 'react';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, portraitOf, type PortraitInput, type PortraitSpec } from '../engine/avatar';

const EYE = ['#3b2a1a', '#2f5d8a', '#3f7a4a', '#6b6f78'];
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `#${[c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`; };

// v1.37.1: Haar in zwei Ebenen – hinten (hinter Kopf/Nacken) und vorn (Haaransatz, Schläfen, Pony überlappen den Schädel,
// Kontaktschatten auf der Stirn). Alle Stile gehen von derselben Schädel-Ellipse aus, damit nichts vom Kopf abhebt.
type Line = 'part' | 'quiff' | 'high' | 'sidepart' | 'center' | 'fringe' | 'bangs' | 'sweep' | 'receding';
interface HairDef { vol: number; line: Line; side?: number; bumps?: number; thin?: boolean; bun?: boolean; locks?: number; tail?: 'side' | 'braid' }
const MALE_STYLE: HairDef[] = [
  { vol: 1.7, line: 'part', side: 32 }, { vol: 2.7, line: 'quiff', side: 31 }, { vol: 0.9, line: 'high', side: 30, thin: true },
  { vol: 1.9, line: 'sidepart', side: 32 }, { vol: 2.6, line: 'high', bumps: 10, side: 33 }, { vol: 0.7, line: 'receding', side: 33 },
  { vol: 2.3, line: 'sweep', side: 37 }, { vol: 1.9, line: 'fringe', side: 32 }, { vol: 3.2, line: 'fringe', side: 35 }, { vol: 1.5, line: 'part', side: 31 },
];
const FEMALE_STYLE: HairDef[] = [
  { vol: 1.9, line: 'center', side: 33, locks: 47 }, { vol: 2.1, line: 'sidepart', side: 33, locks: 41 }, { vol: 1.5, line: 'sweep', side: 31, bun: true },
  { vol: 1.9, line: 'part', side: 32, tail: 'side' }, { vol: 2.8, line: 'high', bumps: 10, side: 34, locks: 39 }, { vol: 1.5, line: 'fringe', side: 31 },
  { vol: 2.3, line: 'center', side: 33, locks: 49 }, { vol: 1.9, line: 'part', side: 32, tail: 'braid' }, { vol: 2.1, line: 'bangs', side: 33, locks: 43 }, { vol: 2.1, line: 'sidepart', side: 33, locks: 41 },
];
const hairDef = (p: PortraitSpec): HairDef => (p.gender === 'F' ? FEMALE_STYLE : MALE_STYLE)[p.hairStyle] ?? MALE_STYLE[0];

/** Hinterer Teil des Haares (hinter Kopf, Nacken und Schultern). */
function BackHair({ p, W, fill }: { p: PortraitSpec; W: number; fill: string }) {
  const L = 32 - W - 2.6, R = 32 + W + 2.6;
  if (p.gender === 'F') {
    switch (p.hairStyle) {
      case 0: return <path d={`M${L} 26C${L - 2} 44 ${L} 54 ${L + 2} 58H${R - 2}C${R} 54 ${R + 2} 44 ${R} 26Z`} fill={fill} />;
      case 1: case 9: return <path d={`M${L} 26C${L - 1} 37 ${L + 1} 42 ${L + 4} 43H${R - 4}C${R - 1} 42 ${R + 1} 37 ${R} 26Z`} fill={fill} />;
      case 4: return <g fill={fill}><ellipse cx="32" cy="30" rx={W + 4.5} ry="12" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={L + 0.5 + i * ((R - L - 1) / 4)} cy={32 + (i % 2) * 5} r="5" />)}</g>;
      case 6: return <path d={`M${L} 26C${L - 3} 38 ${L + 3} 46 ${L} 56C${L + 5} 60 ${R - 5} 60 ${R} 56C${R - 3} 46 ${R + 3} 38 ${R} 26Z`} fill={fill} />;
      case 8: return <path d={`M${L} 26C${L - 1} 40 ${L + 1} 46 ${L + 3} 49H${R - 3}C${R - 1} 46 ${R + 1} 40 ${R} 26Z`} fill={fill} />;
      default: return null;
    }
  }
  if (p.hairStyle === 6) return <path d={`M${L + 1.5} 27C${L + 1} 36 ${L + 2.5} 40 ${L + 5} 41H${R - 5}C${R - 2.5} 40 ${R - 1} 36 ${R - 1.5} 27Z`} fill={fill} />;
  return null;
}

/** Vorderer Teil: Kappe über dem Schädel + Haaransatz + Schläfen/Koteletten + stilabhängige Extras. */
function hairParts(p: PortraitSpec, W: number) {
  const d = hairDef(p); const rx = W + 1.5 + d.vol * 0.35; const ry = 8.4 + d.vol; const cy = 28;
  const L = 32 - rx, R = 32 + rx; const r0 = 32 + W - 0.7, l0 = 32 - W + 0.7; const sy = d.side ?? 31;
  const lines: Record<Line, string> = {
    part: `C${r0 - 0.4} 23 ${37} 20.6 ${31} 21.3C${26} 21.9 ${l0 + 1.6} 24 ${l0} 28`,
    quiff: `C${r0} 22 ${38} 19.6 32 19.6C${26} 19.6 ${l0} 22 ${l0} 28`,
    high: `C${r0} 24 ${38} 22 32 22C${26} 22 ${l0} 24 ${l0} 28`,
    sidepart: `C${r0} 24 ${38} 21.6 ${34} 21.6C${30} 21.8 ${28.5} 24.4 ${25} 24.2C${l0 + 1.2} 24.2 ${l0} 26 ${l0} 28`,
    center: `C${r0 - 0.3} 24 ${38} 21.4 32 20.2C${26} 21.4 ${l0 + 0.3} 24 ${l0} 28`,
    fringe: `C${r0 - 0.4} 25 ${37} 24 ${35} 24.6Q${33} 22.6 ${30.5} 24.4Q${28} 22.8 ${25.5} 24.7C${l0 + 1} 24.9 ${l0} 26.4 ${l0} 28`,
    bangs: `C${r0} 26 ${38} 24.2 32 24.2C${26} 24.2 ${l0} 26 ${l0} 28`,
    sweep: `C${r0} 24 ${38} 21 32 21C${26} 21 ${l0} 24 ${l0} 28`,
    receding: `C${r0 - 0.2} 25 ${37} 21.2 32 21C${27} 21.2 ${l0 + 0.2} 25 ${l0} 28`,
  };
  const t = rx - (W - 0.7);
  const main = `M${L} ${sy}L${L} ${cy}A${rx} ${ry} 0 0 1 ${R} ${cy}L${R} ${sy}L${R - t} ${sy}L${R - t} 28L${r0} 28${lines[d.line]}L${L + t} 28L${L + t} ${sy}Z`;
  const extras: React.ReactNode[] = [];
  if (d.bumps) {
    const n = d.bumps; const br = 4.6 + d.vol * 0.25;
    for (let i = 0; i < n; i++) {
      const th = Math.PI * (1.02 + (0.96 * i) / (n - 1)); // oben, links → rechts
      extras.push(<circle key={`b${i}`} cx={32 + (rx - 0.6) * Math.cos(th)} cy={cy + (ry - 0.6) * Math.sin(th)} r={br} />);
    }
    // Locken an den Seiten
    extras.push(<circle key="sl" cx={L + 1.6} cy="31" r="4.2" />, <circle key="sr" cx={R - 1.6} cy="31" r="4.2" />);
    if (p.gender === 'F') extras.push(<circle key="sl2" cx={L + 1.2} cy="37" r="4" />, <circle key="sr2" cx={R - 1.2} cy="37" r="4" />);
  }
  if (d.bun) extras.push(<circle key="bun" cx="32" cy={cy - ry + 0.6} r="5.4" />, <circle key="bun2" cx="32" cy={cy - ry + 3} r="4.4" />);
  if (d.locks) {
    const ll = d.locks;
    extras.push(
      <path key="lk1" d={`M${L + 0.2} 29C${L - 1.6} ${(29 + ll) / 2} ${L - 0.4} ${ll - 3} ${L + 1} ${ll}L${L + t + 0.6} ${ll - 1.5}C${L + t - 0.2} 38 ${L + t - 0.6} 33 ${L + t} 28Z`} />,
      <path key="lk2" d={`M${R - 0.2} 29C${R + 1.6} ${(29 + ll) / 2} ${R + 0.4} ${ll - 3} ${R - 1} ${ll}L${R - t - 0.6} ${ll - 1.5}C${R - t + 0.2} 38 ${R - t + 0.6} 33 ${R - t} 28Z`} />,
    );
  }
  if (d.tail === 'side') extras.push(<path key="tl" d={`M${R - 2.2} 22C${R + 8} 22 ${R + 9} 40 ${R + 3.6} 48C${R + 3.4} 40 ${R + 2} 34 ${R - 2.4} 30Z`} />);
  if (d.tail === 'braid') for (let i = 0; i < 5; i++) extras.push(<ellipse key={`br${i}`} cx={R + 1.2 - i * 0.5} cy={33 + i * 4.8} rx="3.1" ry="2.7" />);
  const shine = `M${32 - rx * 0.62} ${cy - ry * 0.55}Q${32 - rx * 0.1} ${cy - ry * 1.02} ${32 + rx * 0.45} ${cy - ry * 0.82}`;
  return { main, extras, shine, rx, ry, cy, thin: d.thin, hairline: lines[d.line], r0 };
}

function FrontHair({ p, W, fill, hl, gid }: { p: PortraitSpec; W: number; fill: string; hl: string; gid: string }) {
  const h = hairParts(p, W); const dk = shade(fill, 0.68);
  return (
    <g opacity={h.thin ? 0.78 : 1}>
      <g fill={`url(#${gid})`}>
        <path d={h.main} />{h.extras}
      </g>
      {/* Strähnen + Glanz */}
      <g fill="none" strokeLinecap="round">
        <path d={`M${32 - h.rx * 0.78} ${h.cy - h.ry * 0.3}Q${32 - h.rx * 0.3} ${h.cy - h.ry * 0.95} 32 ${h.cy - h.ry * 0.9}`} stroke={dk} strokeWidth=".7" opacity=".35" />
        <path d={`M${32 + h.rx * 0.78} ${h.cy - h.ry * 0.3}Q${32 + h.rx * 0.3} ${h.cy - h.ry * 0.95} 32 ${h.cy - h.ry * 0.9}`} stroke={dk} strokeWidth=".7" opacity=".3" />
        <path d={h.shine} stroke={hl} strokeWidth="1.7" opacity=".42" />
      </g>
      {/* weiche Haaransatz-Kante */}
      <path d={`M${32 + W - 0.7} 28${h.hairline}`} fill="none" stroke={dk} strokeWidth=".7" opacity=".4" />
    </g>
  );
}

function Outfit({ p, id, accent }: { p: PortraitSpec; id: string; accent: string }) {
  const f = p.gender === 'F';
  const body = (fill: string, extra?: React.ReactNode) => <g><path d="M6 64C7 49 17 44 32 44S57 49 58 64Z" fill={`url(#${id}o)`} /><path d="M6 64C7 49 17 44 32 44S57 49 58 64Z" fill={fill} opacity="0" />{extra}</g>;
  switch (p.outfitKind) {
    case 'COAT': return <g>{body('#fff')}<path d="M26 44l6 10 6-10" fill={`url(#${id}s)`} /><path d="M24 44l8 20M40 44l-8 20" stroke="#cbd5e1" strokeWidth=".8" /><path d="M22 47c-4 4 -2 10 3 10s6-4 3-8" fill="none" stroke="#475569" strokeWidth="1.1" /><circle cx="25" cy="57.5" r="1.7" fill="#94a3b8" /></g>;
    case 'VEST': return <g>{body('#475569')}<path d="M18 46L26 64H20Z" fill="#f97316" /><path d="M46 46L38 64H44Z" fill="#f97316" /><path d="M24 44l8 8 8-8" fill="#f97316" /><path d="M20 55h6M38 55h6" stroke="#fde68a" strokeWidth="1.6" /></g>;
    case 'JACKET': return <g>{body('#334155')}<path d="M32 46l-8 18h-4l6-19zM32 46l8 18h4l-6-19z" fill="#1e293b" /><path d="M27 44l5 9 5-9" fill="#f8fafc" />{f ? null : <path d="M32 50l-2 3 2 8 2-8z" fill="#ef4444" />}</g>;
    case 'SHIRT': return <g>{body(accent)}<path d="M27 44l5 8 5-8" fill="#fff" stroke="#e2e8f0" strokeWidth=".6" />{!f && p.role === 'SALES' ? <path d="M32 51l-2 3 2 9 2-9z" fill="#2563eb" /> : null}<path d="M32 52v12" stroke="#fff" strokeWidth=".7" opacity=".7" /></g>;
    case 'CASUAL': return <g>{body(accent)}<path d="M25 44q7 5 14 0" fill="none" stroke={shade(accent, 0.7)} strokeWidth="2" strokeLinecap="round" /></g>;
    case 'HEADSET': return <g>{body('#fff')}<path d="M26 44l6 7 6-7" fill="#fff" stroke="#cbd5e1" strokeWidth=".7" /><rect x="35.5" y="52" width="6.5" height="3.6" rx="1" fill="#fff" stroke="#94a3b8" strokeWidth=".5" /></g>;
    default: return <g>{body('#0ea5e9')}<path d="M26 44l6 6 6-6" fill="#fff" opacity=".9" /><path d="M24 44q8 6 16 0" fill="none" stroke="#fff" strokeWidth="1.3" opacity=".8" />{p.role === 'LEADER' ? <path d="M43 51l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="#fbbf24" stroke="#b45309" strokeWidth=".4" /> : null}</g>;
  }
}

const OUTFIT_BASE: Record<PortraitSpec['outfitKind'], (p: PortraitSpec) => string> = {
  COAT: () => '#ffffff', VEST: () => '#64748b', JACKET: () => '#475569', SHIRT: (p) => (p.gender === 'F' ? '#93c5fd' : '#bfdbfe'), CASUAL: (p) => OUTFIT_COLORS[p.outfitColor], HEADSET: () => '#f8fafc', CLEANER: (p) => (p.role === 'LEADER' ? '#0369a1' : p.role === 'NEWBIE' ? '#34d399' : '#0ea5e9'),
};
const ROLE_PIN: Record<string, { c: string; t: string }> = { OWNER: { c: '#f59e0b', t: '★' }, LEADER: { c: '#0369a1', t: 'T' }, SKILLED: { c: '#0ea5e9', t: 'F' }, NEWBIE: { c: '#10b981', t: 'N' }, DISPATCH: { c: '#8b5cf6', t: 'D' }, ACCOUNTING: { c: '#64748b', t: 'B' }, SALES: { c: '#ef4444', t: 'V' } };

/** Soft-3D-Porträt: Verläufe, Glanzlichter, weiche Schatten; deterministisch aus Seed + Personendaten. */
export function CharacterAvatar(props: PortraitInput & { size?: number; label?: string; pin?: boolean; className?: string }) {
  const { size = 44, label, pin = true, className } = props;
  const uid = useId().replace(/[^a-z0-9]/gi, ''); const id = `ca${uid}`;
  const p = portraitOf(props);
  const [s1, s2] = SKIN_TONES[p.skin]; const W = [11.2, 12.2, 13.2][p.head];
  const hair = p.gray ? (p.band === 'SENIOR' ? '#c9ccd2' : '#8f9299') : HAIR_COLORS[p.hairColor];
  const base = OUTFIT_BASE[p.outfitKind](p); const outfitShadow = shade(base, 0.78);
  const mood = p.mood; const female = p.gender === 'F';
  const eyeY = 29.5;
  const faceD = `M${32 - W} 28C${32 - W} 17 ${32 + W} 17 ${32 + W} 28C${32 + W} 38 ${32 + W * 0.55} 44.5 32 44.5C${32 - W * 0.55} 44.5 ${32 - W} 38 ${32 - W} 28Z`;
  const hp = hairParts(p, W); const mouthY = 38.6;
  const mouth = mood === 'HAPPY' ? `M${28.2} ${mouthY - 0.4}Q32 ${mouthY + 3.4} ${35.8} ${mouthY - 0.4}` : mood === 'TIRED' ? `M28.8 ${mouthY + 1}Q32 ${mouthY - 0.6} 35.2 ${mouthY + 1}` : `M29 ${mouthY}Q32 ${mouthY + 1.4} 35 ${mouthY}`;
  const lipC = female ? '#c2566b' : '#a85a55';
  const pinInfo = p.role ? ROLE_PIN[p.role] : undefined;
  return (
    <span className={`inline-block shrink-0 ${className ?? ''}`} style={{ width: size, height: size }} role="img" aria-label={label ?? 'Porträt'} data-portrait={p.key} data-gender={p.gender}>
      <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${id}b`} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={shade(OUTFIT_COLORS[p.outfitColor], 1.0) + '33'} /></radialGradient>
          <radialGradient id={`${id}h`} cx="38%" cy="30%" r="75%"><stop offset="0" stopColor={s1} /><stop offset="1" stopColor={s2} /></radialGradient>
          <linearGradient id={`${id}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(base, 1.08)} /><stop offset="1" stopColor={outfitShadow} /></linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(base, 1.0)} /><stop offset="1" stopColor={shade(base, 0.85)} /></linearGradient>
          <linearGradient id={`${id}n`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s2} /><stop offset="1" stopColor={s1} /></linearGradient>
          <linearGradient id={`${id}hr`} gradientUnits="userSpaceOnUse" x1="22" y1="8" x2="42" y2="44"><stop offset="0" stopColor={shade(hair, 1.32)} /><stop offset=".45" stopColor={hair} /><stop offset="1" stopColor={shade(hair, 0.66)} /></linearGradient>
          <radialGradient id={`${id}fv`} cx="46%" cy="38%" r="64%"><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor={shade(s2, 0.62)} stopOpacity=".5" /></radialGradient>
          <linearGradient id={`${id}jw`} x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor={shade(s2, 0.5)} stopOpacity=".34" /></linearGradient>
          <radialGradient id={`${id}ck`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff7f86" stopOpacity=".5" /><stop offset="1" stopColor="#ff7f86" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}ir`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor={shade(EYE[p.eyeColor], 1.7)} /><stop offset="1" stopColor={shade(EYE[p.eyeColor], 0.7)} /></radialGradient>
          <filter id={`${id}bl`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".9" /></filter>
          <clipPath id={`${id}fc`}><path d={faceD} /></clipPath>
          <clipPath id={`${id}c`}><circle cx="32" cy="32" r="31" /></clipPath>
          <filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" floodColor="#1e2a44" floodOpacity=".28" /></filter>
        </defs>
        <circle cx="32" cy="32" r="31" fill={`url(#${id}b)`} stroke="#ffffff" strokeWidth="1.6" filter={`url(#${id}f)`} />
        <g clipPath={`url(#${id}c)`}>
          <BackHair p={p} W={W} fill={hair} />
          <Outfit p={p} id={id} accent={base} />
          <path d="M26.5 38v7.5Q32 49 37.5 45.5V38Z" fill={`url(#${id}n)`} />
          <path d="M26.5 43.5Q32 47 37.5 43.5V41.5Q32 45 26.5 41.5Z" fill="#000" opacity=".09" />
          <g fill={s2}><ellipse cx={32 - W + 0.1} cy="31.4" rx="1.9" ry="2.7" /><ellipse cx={32 + W - 0.1} cy="31.4" rx="1.9" ry="2.7" /></g>
          <g fill={shade(s2, 0.78)} opacity=".55"><ellipse cx={32 - W - 0.1} cy="31.6" rx=".8" ry="1.5" /><ellipse cx={32 + W + 0.1} cy="31.6" rx=".8" ry="1.5" /></g>
          <path d={faceD} fill={`url(#${id}h)`} />
          <path d={faceD} fill={`url(#${id}fv)`} /><path d={faceD} fill={`url(#${id}jw)`} />
          <ellipse cx="29" cy="22.6" rx="6.5" ry="2.8" fill="#fff" opacity=".22" />
          <ellipse cx="25.4" cy="35.4" rx="3.6" ry="2.5" fill={`url(#${id}ck)`} opacity={female ? 1 : 0.7} /><ellipse cx="38.6" cy="35.4" rx="3.6" ry="2.5" fill={`url(#${id}ck)`} opacity={female ? 1 : 0.7} />
          <path d={`M${32 - W * 0.55} 41.5Q32 47.6 ${32 + W * 0.55} 41.5`} stroke={shade(s2, 0.6)} strokeWidth="1.4" fill="none" opacity=".16" filter={`url(#${id}bl)`} />
          {/* Kontaktschatten der Haare auf der Stirn */}
          <g clipPath={`url(#${id}fc)`} filter={`url(#${id}bl)`}><path d={hp.main} transform="translate(0 1.5)" fill="#2a1a14" opacity=".3" /></g>
          <FrontHair p={p} W={W} fill={hair} hl="#ffffff" gid={`${id}hr`} />
          {p.beard > 0 && (p.beard === 3
            ? <path d={`M28 ${mouthY - 2.6}Q32 ${mouthY - 4.2} 36 ${mouthY - 2.6}Q32 ${mouthY - 1.4} 28 ${mouthY - 2.6}Z`} fill={shade(hair, 0.85)} />
            : <path d={`M${32 - W + 0.6} 31C${32 - W} 42 ${32 - 5} 46 32 46C${32 + 5} 46 ${32 + W} 42 ${32 + W - 0.6} 31C${32 + W - 3} 38 ${32 + 6} 40.6 32 40.6C${32 - 6} 40.6 ${32 - W + 3} 38 ${32 - W + 0.6} 31Z`} fill={hair} opacity={p.beard === 1 ? 0.4 : 0.95} />)}
          {/* Brauen */}
          <path d={`M23.2 ${eyeY - 4}q3.2 -1.6 6 0M34.8 ${eyeY - 4}q3.2 -1.6 6 0`} stroke={shade(hair, 0.75)} strokeWidth={[1, 1.4, 0.8][p.brows] + (female ? -0.1 : 0.2)} strokeLinecap="round" fill="none" opacity=".9" transform={mood === 'TIRED' ? 'translate(0 .8)' : undefined} />
          {/* Augen */}
          {mood === 'TIRED' ? <g><path d={`M23.4 ${eyeY}q2.8 1.9 5.6 0M35 ${eyeY}q2.8 1.9 5.6 0`} stroke="#2a1f1f" strokeWidth="1.3" fill="none" strokeLinecap="round" /><path d={`M23.6 ${eyeY + 2.6}q2.6 1.2 5 0M35.2 ${eyeY + 2.6}q2.6 1.2 5 0`} stroke="#8d6a86" strokeWidth=".7" fill="none" opacity=".55" /></g> : (
            <g>{[26.2, 37.8].map((x) => <g key={x}><ellipse cx={x} cy={eyeY} rx="2.9" ry={mood === 'HAPPY' ? 2.4 : 2.7} fill="#fff" /><circle cx={x} cy={eyeY + 0.2} r="1.8" fill={`url(#${id}ir)`} /><path d={`M${x - 2.9} ${eyeY - 0.3}Q${x} ${eyeY - 3.6} ${x + 2.9} ${eyeY - 0.3}`} stroke="#3a2a2a" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".75" /><circle cx={x} cy={eyeY + 0.2} r=".8" fill="#111" /><circle cx={x + 0.7} cy={eyeY - 0.7} r=".6" fill="#fff" /><circle cx={x - 0.6} cy={eyeY + 0.8} r=".28" fill="#fff" opacity=".8" /></g>)}
              {female && <path d={`M23 ${eyeY - 1}q3.2 -2.2 6 .2M35 ${eyeY - .8}q2.8 -2.4 6 -.2`} stroke="#2a1f1f" strokeWidth=".7" fill="none" opacity=".8" />}</g>)}
          {/* Nase */}
          <path d={`M32 ${33}q${[1.4, 2, 1][p.nose]} 3 -.2 4.2`} stroke={shade(s2, 0.82)} strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".7" />
          {/* Mund */}
          <path d={mouth} stroke={p.beard > 1 ? '#e2c1b8' : lipC} strokeWidth={female ? 1.7 : 1.4} fill="none" strokeLinecap="round" />
          {p.band === 'SENIOR' && <g stroke={shade(s2, 0.8)} strokeWidth=".6" fill="none" opacity=".6" strokeLinecap="round"><path d={`M27.6 ${mouthY - 3}q-.8 3 .2 5.6M36.4 ${mouthY - 3}q.8 3 -.2 5.6`} /><path d="M26 20.6q6 -1.6 12 0M27.5 22.4q4.5 -1 9 0" /><path d="M22.8 30.4l-1.6.6M41.2 30.4l1.6.6" /></g>}
          {p.band === 'MID' && <path d={`M28 ${mouthY - 2.6}q-.6 2.4 .1 4.2M36 ${mouthY - 2.6}q.6 2.4 -.1 4.2`} stroke={shade(s2, 0.8)} strokeWidth=".5" fill="none" opacity=".4" />}
          {mood === 'TIRED' && <path d="M45 24q1.6 2.6 0 4.2q-1.6 -1.6 0 -4.2z" fill="#7dd3fc" opacity=".8" />}
          {/* Brille */}
          {p.glasses === 1 && <g fill="#bfe3ff" fillOpacity=".18" stroke="#334155" strokeWidth=".9"><circle cx="26.2" cy={eyeY} r="4.2" /><circle cx="37.8" cy={eyeY} r="4.2" /><path d={`M30.4 ${eyeY}h3.2M22 ${eyeY - .4}l-1.5-.6M42 ${eyeY - .4}l1.5-.6`} fill="none" /></g>}
          {p.glasses === 2 && <g fill="#bfe3ff" fillOpacity=".18" stroke="#334155" strokeWidth=".9"><rect x="21.6" y={eyeY - 3.3} width="9.2" height="6.4" rx="1.6" /><rect x="33.2" y={eyeY - 3.3} width="9.2" height="6.4" rx="1.6" /><path d={`M30.8 ${eyeY - .6}h2.4`} fill="none" /></g>}
          {/* Headset */}
          {p.outfitKind === 'HEADSET' && <g fill="none" stroke="#334155" strokeWidth="1.6" strokeLinecap="round"><path d={`M${32 - W - 1.2} 29C${32 - W - 2} 10 ${32 + W + 2} 10 ${32 + W + 1.2} 29`} /><path d={`M${32 + W + 1.2} 30q0 9 -7.4 10.6`} strokeWidth="1.2" /><rect x={32 - W - 3.6} y="27" width="3.6" height="6" rx="1.6" fill="#475569" /><circle cx={32 + W - 7} cy={40.4} r="1.5" fill="#475569" /></g>}
        </g>
        {pin && pinInfo && <g><circle cx="52" cy="52" r="8" fill={pinInfo.c} stroke="#fff" strokeWidth="1.5" /><circle cx="49.6" cy="49.6" r="3" fill="#fff" opacity=".25" /><text x="52" y="55.2" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="system-ui,sans-serif">{pinInfo.t}</text></g>}
      </svg>
    </span>
  );
}
