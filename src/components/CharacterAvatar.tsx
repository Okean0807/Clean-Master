import { useState } from 'react';
import { portraitOf, type PortraitInput, type PortraitRole } from '../engine/avatar';
import { portraitFor } from '../engine/portraitPick';

const ROLE_PIN: Partial<Record<PortraitRole, { c: string; t: string }>> = { OWNER: { c: '#f59e0b', t: '★' }, LEADER: { c: '#0369a1', t: 'T' }, SKILLED: { c: '#0ea5e9', t: 'F' }, NEWBIE: { c: '#10b981', t: 'N' }, DISPATCH: { c: '#8b5cf6', t: 'Büro' }, ACCOUNTING: { c: '#64748b', t: 'Büro' }, SALES: { c: '#f97316', t: 'Büro' } };
const initials = (n: string) => n.replace(/^(fr\.?|hr\.?|frau|herr|dr\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

/** v1.71: illustriertes Porträt (WebP, 48er-Katalog, eindeutige Zuteilung je Firma) + dynamische Spiel-Indikatoren (Stimmungsring, Rollen-Plakette).
 *  Fällt bei Ladefehler auf Initialen zurück. */
export function CharacterAvatar(props: PortraitInput & { size?: number; label?: string; pin?: boolean; className?: string; ring?: string; fixed?: string }) {
  const { size = 44, label, pin = true, className, ring, fixed } = props;
  const p = portraitFor({ ...props, fixed: fixed ?? props.face?.portrait });
  const [bad, setBad] = useState<string | null>(null);
  const spec = portraitOf(props); const pinInfo = props.role ? ROLE_PIN[props.role] : undefined;
  const showImg = bad !== p.id;
  return (
    <span className={`relative inline-block shrink-0 ${className ?? ''}`} style={{ width: size, height: size }} role="img" aria-label={label ?? 'Porträt'} data-portrait={p.id} data-gender={spec.gender}>
      <span className="avatar-frame block h-full w-full overflow-hidden rounded-full bg-slate-700" style={{ boxShadow: `0 0 0 ${size >= 56 ? 3 : 2}px ${ring ?? 'rgba(255,255,255,.9)'}, 0 2px 6px rgba(30,42,68,.35)` }}>
        {showImg
          ? <img src={p.src} alt="" width={256} height={256} loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover object-top" onError={() => setBad(p.id)} />
          : <span className="grid h-full w-full place-items-center bg-slate-600 font-semibold text-slate-100" style={{ fontSize: Math.max(9, size * 0.38) }} aria-hidden>{initials(props.name)}</span>}
      </span>
      {pin && pinInfo && size >= 30 && <span className="absolute -bottom-0.5 -right-0.5 grid place-items-center rounded-full font-bold leading-none text-white ring-2 ring-white" style={{ background: pinInfo.c, minWidth: size * 0.3, height: size * 0.3, padding: pinInfo.t.length > 1 ? '0 3px' : 0, fontSize: Math.max(7, size * (pinInfo.t.length > 1 ? 0.15 : 0.2)) }} aria-hidden>{pinInfo.t}</span>}
    </span>
  );
}
