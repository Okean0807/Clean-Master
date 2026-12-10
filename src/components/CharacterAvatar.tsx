import { useId } from 'react';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, portraitOf, type PortraitInput, type PortraitSpec } from '../engine/avatar';

const EYE = ['#3b2a1a', '#2f5d8a', '#3f7a4a', '#6b6f78'];
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `#${[c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`; };

/** Haar hinter dem Kopf (lange Stile). */
function BackHair({ p, W, fill }: { p: PortraitSpec; W: number; fill: string }) {
  const L = 32 - W - 2.5, R = 32 + W + 2.5;
  if (p.gender === 'F') {
    switch (p.hairStyle) {
      case 0: return <path d={`M${L} 28C${L - 2} 44 ${L} 54 ${L + 2} 58H${R - 2}C${R} 54 ${R + 2} 44 ${R} 28Z`} fill={fill} />;
      case 1: case 9: return <path d={`M${L} 28C${L - 1} 38 ${L + 1} 42 ${L + 4} 43H${R - 4}C${R - 1} 42 ${R + 1} 38 ${R} 28Z`} fill={fill} />;
      case 4: return <g fill={fill}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={L + 1 + i * ((R - L - 2) / 4)} cy={30 + (i % 2) * 6} r="5.5" />)}</g>;
      case 6: return <path d={`M${L} 26C${L - 3} 38 ${L + 3} 46 ${L} 56C${L + 5} 60 ${R - 5} 60 ${R} 56C${R - 3} 46 ${R + 3} 38 ${R} 26Z`} fill={fill} />;
      case 8: return <path d={`M${L} 28C${L - 1} 42 ${L + 1} 48 ${L + 3} 52H${R - 3}C${R - 1} 48 ${R + 1} 42 ${R} 28Z`} fill={fill} />;
      default: return null;
    }
  }
  if (p.hairStyle === 6) return <path d={`M${L + 1} 27C${L} 36 ${L + 2} 40 ${L + 4} 41H${R - 4}C${R - 2} 40 ${R} 36 ${R - 1} 27Z`} fill={fill} />;
  if (p.hairStyle === 8) return <circle cx="32" cy="20" r={W + 5.5} fill={fill} />;
  return null;
}
/** Haar vor/auf dem Kopf. */
function FrontHair({ p, W, fill, hl }: { p: PortraitSpec; W: number; fill: string; hl: string }) {
  const a = 32 - W - 1.2, b = 32 + W + 1.2;
  const cap = (top: number, line: number) => `M${a} 30C${a - 1} ${top + 4} ${32 - 6} ${top} 32 ${top}C${32 + 6} ${top} ${b + 1} ${top + 4} ${b} 30C${b - 1} 23 ${b - 4} ${line} 32 ${line}C${32 - W + 4} ${line} ${a + 1} 23 ${a} 30Z`;
  const shine = <path d={`M${32 - 7} ${14}q7 -4 14 0`} stroke={hl} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".5" />;
  if (p.gender === 'F') {
    switch (p.hairStyle) {
      case 0: return <g><path d={`M${a} 30C${a - 2} 12 ${b + 2} 12 ${b} 30C${b - 2} 21 ${32 + 4} 17 ${32 - 8} 20C${a + 3} 22 ${a + 1} 26 ${a} 30Z`} fill={fill} />{shine}</g>;
      case 1: return <g><path d={cap(10, 19)} fill={fill} />{shine}</g>;
      case 2: return <g><circle cx="32" cy="8.5" r="5.2" fill={fill} /><path d={cap(11, 18)} fill={fill} />{shine}</g>;
      case 3: return <g><path d={`M${b - 1} 20C${b + 7} 24 ${b + 6} 40 ${b + 1} 46C${b + 1} 36 ${b - 1} 28 ${b - 3} 24Z`} fill={fill} /><path d={cap(10, 18)} fill={fill} />{shine}</g>;
      case 4: return <g fill={fill}>{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={a + 1 + i * ((b - a - 2) / 5)} cy={i % 2 ? 14 : 12.5} r="4.6" />)}</g>;
      case 5: return <g><path d={`M${a} 28C${a - 1} 12 ${b + 1} 11 ${b} 26C${b - 2} 20 ${b - 6} 17 ${32 - 2} 17C${32 - 8} 18 ${a + 3} 22 ${a} 28Z`} fill={fill} />{shine}</g>;
      case 6: return <g><path d={`M${a} 30C${a - 2} 11 ${b + 2} 11 ${b} 30C${b - 3} 22 ${32 + 2} 18 ${32 - 9} 21C${a + 4} 23 ${a + 1} 27 ${a} 30Z`} fill={fill} />{shine}</g>;
      case 7: return <g><path d={cap(10, 18)} fill={fill} />{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={b + 1.5 - i * 0.6} cy={32 + i * 4.6} rx="2.6" ry="2.4" fill={fill} />)}</g>;
      case 8: return <g><path d={`M${a} 30C${a - 2} 11 ${b + 2} 11 ${b} 30C${b - 2} 24 ${32 + 6} 18 ${a + 3} 24C${a + 2} 25 ${a + 1} 27 ${a} 30Z`} fill={fill} />{shine}</g>;
      default: return <g><path d={cap(10, 21)} fill={fill} /><path d={`M${a + 2} 22Q32 17 ${b - 2} 22`} stroke={shade(fill, 0.7)} strokeWidth="1" fill="none" />{shine}</g>;
    }
  }
  switch (p.hairStyle) {
    case 0: return <g><path d={cap(11, 19)} fill={fill} />{shine}</g>;
    case 1: return <g><path d={cap(11, 19)} fill={fill} /><path d={`M${a + 1} 21Q${32 - 3} 14 ${b} 20Q${32 + 4} 18 ${a + 1} 21Z`} fill={shade(fill, 1.15)} />{shine}</g>;
    case 2: return <path d={cap(13, 20)} fill={fill} opacity=".5" />;
    case 3: return <g><path d={cap(11, 19)} fill={fill} /><ellipse cx="34" cy="10.5" rx={W - 2.5} ry="4.2" fill={fill} />{shine}</g>;
    case 4: return <g fill={fill}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={a + 1.5 + i * ((b - a - 3) / 4)} cy={i % 2 ? 13.5 : 12} r="4.4" />)}</g>;
    case 5: return <g fill={fill}><path d={`M${a} 31C${a - 1.5} 24 ${a} 20 ${a + 2} 18C${a + 2} 22 ${a + 2} 26 ${a + 3} 29Z`} /><path d={`M${b} 31C${b + 1.5} 24 ${b} 20 ${b - 2} 18C${b - 2} 22 ${b - 2} 26 ${b - 3} 29Z`} /></g>;
    case 6: return <g><path d={cap(10, 18)} fill={fill} />{shine}</g>;
    case 7: return <g><path d={cap(11, 17)} fill={fill} />{shine}</g>;
    case 8: return <path d={cap(11, 18)} fill={fill} />;
    default: return <g><path d={`M${a - 1} 21C${a} 8 ${b} 8 ${b + 1} 21Z`} fill="#ef4444" /><rect x={a - 3} y="19" width={b - a + 6} height="3.4" rx="1.6" fill={shade('#ef4444', 0.8)} /></g>;
  }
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
  const eyeY = 29.5; const mouthY = 38.6;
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
          <clipPath id={`${id}c`}><circle cx="32" cy="32" r="31" /></clipPath>
          <filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" floodColor="#1e2a44" floodOpacity=".28" /></filter>
        </defs>
        <circle cx="32" cy="32" r="31" fill={`url(#${id}b)`} stroke="#ffffff" strokeWidth="1.6" filter={`url(#${id}f)`} />
        <g clipPath={`url(#${id}c)`}>
          <BackHair p={p} W={W} fill={hair} />
          <Outfit p={p} id={id} accent={base} />
          <path d="M26.5 38v7.5Q32 49 37.5 45.5V38Z" fill={`url(#${id}n)`} />
          <path d="M26.5 43.5Q32 47 37.5 43.5V41.5Q32 45 26.5 41.5Z" fill="#000" opacity=".09" />
          <ellipse cx={32 - W - 0.4} cy="31.5" rx="2.2" ry="3.2" fill={s2} /><ellipse cx={32 + W + 0.4} cy="31.5" rx="2.2" ry="3.2" fill={s2} />
          <path d={`M${32 - W} 28C${32 - W} 17 ${32 + W} 17 ${32 + W} 28C${32 + W} 38 ${32 + W * 0.55} 44.5 32 44.5C${32 - W * 0.55} 44.5 ${32 - W} 38 ${32 - W} 28Z`} fill={`url(#${id}h)`} />
          <ellipse cx="25.8" cy="35.8" rx="2.6" ry="1.7" fill="#ff8a8a" opacity={female ? 0.3 : 0.2} /><ellipse cx="38.2" cy="35.8" rx="2.6" ry="1.7" fill="#ff8a8a" opacity={female ? 0.3 : 0.2} />
          <FrontHair p={p} W={W} fill={hair} hl="#ffffff" />
          {p.beard > 0 && (p.beard === 3
            ? <path d={`M28 ${mouthY - 2.6}Q32 ${mouthY - 4.2} 36 ${mouthY - 2.6}Q32 ${mouthY - 1.4} 28 ${mouthY - 2.6}Z`} fill={shade(hair, 0.85)} />
            : <path d={`M${32 - W + 0.6} 31C${32 - W} 42 ${32 - 5} 46 32 46C${32 + 5} 46 ${32 + W} 42 ${32 + W - 0.6} 31C${32 + W - 3} 38 ${32 + 6} 40.6 32 40.6C${32 - 6} 40.6 ${32 - W + 3} 38 ${32 - W + 0.6} 31Z`} fill={hair} opacity={p.beard === 1 ? 0.4 : 0.95} />)}
          {/* Brauen */}
          <path d={`M23.2 ${eyeY - 4}q3.2 -1.6 6 0M34.8 ${eyeY - 4}q3.2 -1.6 6 0`} stroke={shade(hair, 0.75)} strokeWidth={[1, 1.4, 0.8][p.brows] + (female ? -0.1 : 0.2)} strokeLinecap="round" fill="none" opacity=".9" transform={mood === 'TIRED' ? 'translate(0 .8)' : undefined} />
          {/* Augen */}
          {mood === 'TIRED' ? <g><path d={`M23.4 ${eyeY}q2.8 1.9 5.6 0M35 ${eyeY}q2.8 1.9 5.6 0`} stroke="#2a1f1f" strokeWidth="1.3" fill="none" strokeLinecap="round" /><path d={`M23.6 ${eyeY + 2.6}q2.6 1.2 5 0M35.2 ${eyeY + 2.6}q2.6 1.2 5 0`} stroke="#8d6a86" strokeWidth=".7" fill="none" opacity=".55" /></g> : (
            <g>{[26.2, 37.8].map((x) => <g key={x}><ellipse cx={x} cy={eyeY} rx="2.9" ry={mood === 'HAPPY' ? 2.4 : 2.7} fill="#fff" /><circle cx={x} cy={eyeY + 0.2} r="1.75" fill={EYE[p.eyeColor]} /><circle cx={x} cy={eyeY + 0.2} r=".8" fill="#111" /><circle cx={x + 0.7} cy={eyeY - 0.6} r=".55" fill="#fff" /></g>)}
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
