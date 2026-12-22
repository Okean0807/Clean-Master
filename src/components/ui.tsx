import { useT, tr, numLocale } from '../i18n';
import { explainBadge } from '../engine/explain';
import Hint from './Hint';
import Tip from './Tip';
import type { ReactNode } from 'react';
import { GLOSSARY } from '../data/catalog';
import type { CustomerStatus, PricingPackageId } from '../types/game';

/** v1.58.2: Texte (Strings) der Design-System-Bausteine laufen zentral durch das Wörterbuch; bereits übersetzte/dynamische Texte bleiben unverändert. */
const LX = (t: (de: string) => string, x: ReactNode): ReactNode => (typeof x === 'string' ? t(x) : x);
export const eur = (n: number) => `${(Math.round(n) || 0).toLocaleString(numLocale())}\u00A0€`; // v1.63: nie „-0 €“
/** v1.63: Betrag mit Cent (Smeta-Konvergenz); nie „-0,00“. */
export const eur2 = (n: number) => `${((Math.round(n * 100) / 100) || 0).toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00A0€`;
export type Tone = 'slate' | 'green' | 'red' | 'amber' | 'sky' | 'violet';

const TONE_BADGE: Record<Tone, string> = {
  slate: 'bg-slate-800 text-slate-300 ring-slate-700',
  green: 'bg-emerald-950 text-emerald-300 ring-emerald-800',
  red: 'bg-rose-950 text-rose-300 ring-rose-800',
  amber: 'bg-amber-950 text-amber-300 ring-amber-800',
  sky: 'bg-sky-950 text-sky-300 ring-sky-800',
  violet: 'bg-violet-950 text-violet-300 ring-violet-800',
};
const TONE_TEXT: Record<Tone, string> = { slate: 'text-slate-100', green: 'text-emerald-400', red: 'text-rose-400', amber: 'text-amber-400', sky: 'text-sky-400', violet: 'text-violet-400' };
const TONE_BAR: Record<Tone, string> = { slate: 'bg-slate-500', green: 'bg-emerald-500', red: 'bg-rose-500', amber: 'bg-amber-500', sky: 'bg-sky-500', violet: 'bg-violet-500' };
const TONE_EDGE: Record<Tone, string> = { slate: 'border-l-slate-600', green: 'border-l-emerald-500', red: 'border-l-rose-500', amber: 'border-l-amber-500', sky: 'border-l-sky-500', violet: 'border-l-violet-500' };
export const toneEdge = (t: Tone) => TONE_EDGE[t];
export const toneText = (t: Tone) => TONE_TEXT[t];

export function Card({ title, children, right, subtitle, tone, className = '' }: { title?: ReactNode; children: ReactNode; right?: ReactNode; subtitle?: ReactNode; tone?: Tone; className?: string }) {
  const t = useT();
  return (
    <section className={`card p-3 sm:p-4 ${tone ? `border-l-4 ${TONE_EDGE[tone]}` : ''} ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-0">
            <h2 className="text-[0.9375rem] font-semibold leading-tight text-slate-100">{LX(t, title)}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{LX(t, subtitle)}</p>}
          </div>
          {right && <div className="max-w-full shrink-0">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** v1.72.2: kräftiger Vektorpfeil für alle „Zurück“-Schaltflächen (folgt `currentColor`). */
export function BackArrow({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></svg>;
}

export function Btn({ children, onClick, disabled, tone = 'primary', className = '', size = 'md', title, 'aria-label': ariaLabel, 'data-testid': testId }: { 'data-testid'?: string; 'aria-label'?: string; children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'primary' | 'ghost' | 'danger' | 'warn'; className?: string; size?: 'sm' | 'md' | 'lg'; title?: string }) {
  const tones = { primary: 'bg-accent-600 hover:bg-accent-500 text-white shadow-sm shadow-accent-950', ghost: 'bg-slate-800 hover:bg-slate-700 text-slate-200 ring-1 ring-slate-700', danger: 'bg-rose-700 hover:bg-rose-600 text-white', warn: 'bg-amber-600 hover:bg-amber-500 text-white' };
  const sizes = { sm: 'min-h-[34px] px-2.5 text-xs', md: 'min-h-[40px] px-3.5 text-sm', lg: 'min-h-[48px] px-5 text-base' };
  const t = useT();
  return (
    <button type="button" data-testid={testId} aria-label={ariaLabel} title={title ? t(title) : title} disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${sizes[size]} ${className}`}>
      {LX(t, children)}
    </button>
  );
}

export function Bar({ value, tone = 'emerald', label, right, height = 'h-2', tip }: { tip?: string; value: number; tone?: 'emerald' | 'amber' | 'rose' | 'sky' | Tone; label?: ReactNode; right?: ReactNode; height?: string }) {
  const tt = useT(); label = LX(tt, label); right = LX(tt, right);
  const t: Tone = tone === 'emerald' ? 'green' : tone === 'rose' ? 'red' : (tone as Tone);
  return (
    <div className="w-full">
      {(label || right) && <div className="mb-1 flex justify-between text-xs text-slate-400"><span>{tip && label ? <Tip title={typeof label === 'string' ? label : undefined} text={tip}>{label}<span aria-hidden className="ml-1 text-slate-500">ⓘ</span></Tip> : label}</span><span>{right}</span></div>}
      <div className={`bar-track ${height} w-full overflow-hidden rounded-full bg-slate-800`}>
        <div className={`bar-fill h-full rounded-full transition-all duration-500 ${TONE_BAR[t]}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function Term({ k }: { k: keyof typeof GLOSSARY | string }) {
  return <abbr title={tr(GLOSSARY[k] ?? '')} className="cursor-help underline decoration-dotted underline-offset-2">{tr(k)}</abbr>;
}

export const Badge = ({ children, tone = 'slate', title, plain }: { children: ReactNode; tone?: Tone; title?: string; plain?: boolean }) => {
  const t = useT();
  const kids = typeof children === 'string' ? t(children) : Array.isArray(children) ? children.map((x) => (typeof x === 'string' ? t(x) : x)) : children;
  const el = <span className={`inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium ring-1 ring-inset ${TONE_BADGE[tone]}`}>{kids}</span>;
  // v1.31: jedes Badge mit Beschreibung erklärt sich per Tippen (Tap-to-Explain)
  const head = typeof children === 'string' ? children : Array.isArray(children) ? children.filter((x) => typeof x === 'string' || typeof x === 'number').join('').trim() : typeof children === 'number' ? String(children) : undefined;
  // v1.33: ohne eigenes `title` erklärt das zentrale Wörterbuch (`explainBadge`) gängige Beschriftungen automatisch
  const auto = !title && head ? explainBadge(head) : null;
  if (plain || (!title && !auto)) return el; // plain: kein Tap-to-Explain (z. B. Badge in einer Karte, die selbst ein Button ist – keine verschachtelten Buttons)
  return <Tip title={auto?.title ?? (head || undefined)} text={title ?? auto!.text}>{el}</Tip>; // Tip übersetzt Titel/Text selbst
};

/** Kennzahl-Kachel: Wert groß, Einordnung klein, Farbe nach Status. */
export function Stat({ label, value, sub, tone = 'slate', icon, children, hint, className = '' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; icon?: string; children?: ReactNode; hint?: string; className?: string }) {
  const t = useT(); const lb = t(label);
  return (
    <div className={`subcard p-2.5 sm:p-3 ${className}`}>
      <div className="flex items-center gap-1 text-[0.6875rem] font-medium uppercase tracking-wide text-slate-400">{hint ? <Tip title={label} text={hint}><span className="inline-flex items-center gap-1">{icon && <span aria-hidden>{icon}</span>}{lb}<span aria-hidden className="text-slate-500">ⓘ</span></span></Tip> : <>{icon && <span aria-hidden>{icon}</span>}{lb}</>}</div>
      <div className={`mt-0.5 text-xl font-bold leading-tight sm:text-2xl ${TONE_TEXT[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{LX(t, sub)}</div>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  const t = useT();
  return <label className={`block ${className}`}><span className="label">{t(label)}</span>{children}</label>;
}

export function Empty({ icon = '📭', children }: { icon?: string; children: ReactNode }) {
  const t = useT();
  return <div className="rounded-lg border border-dashed border-slate-700 p-4 text-center text-sm text-slate-400"><div className="mb-1 text-2xl" aria-hidden>{icon}</div>{LX(t, children)}</div>;
}

export function PageHeader({ title, children, hint }: { title: string; children?: ReactNode; hint?: string }) {
  const t = useT(); // v1.58.2: Titel, Hinweis und Untertitel (String) zentral übersetzen
  const ti = t(title);
  return <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><h1 className="text-lg font-bold sm:text-xl">{ti}{hint && <Hint title={ti} text={t(hint)} />}</h1>{children && <p className="max-w-xl text-xs text-slate-400">{typeof children === 'string' ? t(children) : children}</p>}</div>;
}

// ---------- Domänen-Badges ----------
export function StatusBadge({ status }: { status: CustomerStatus }) {
  return status === 'VIP_PARTNER' ? <Badge tone="violet" title="VIP-Partner: bleibt bei Zufriedenheit ≥ 75 % vor Abwerbung geschützt">⭐ VIP-Partner</Badge>
    : status === 'STAMMKUNDE' ? <Badge tone="green" title="Stammkunde: stellt Zusatzaufträge in Aussicht">Stammkunde</Badge>
    : <Badge tone="sky" title="Neukunde: noch kaum Bindung">Neukunde</Badge>;
}
const PKG_TONE: Record<PricingPackageId, Tone> = { BASIS: 'slate', SKONTO: 'sky', FESTPREIS_KOMPLETT: 'violet', RAHMENVERTRAG: 'green', NOTDIENST_EXPRESS: 'red' };
export const PKG_SHORT: Record<PricingPackageId, string> = { BASIS: 'Basis', SKONTO: 'Skonto', FESTPREIS_KOMPLETT: 'Festpreis', RAHMENVERTRAG: 'Rahmenvertrag', NOTDIENST_EXPRESS: 'Express' };
export const PackageBadge = ({ id }: { id: PricingPackageId }) => <Badge tone={PKG_TONE[id]}>{PKG_SHORT[id]}</Badge>;
export const RiskBadge = ({ level }: { level: 'NIEDRIG' | 'MITTEL' | 'HOCH' }) => <Badge tone={level === 'HOCH' ? 'red' : level === 'MITTEL' ? 'amber' : 'green'}>Risiko {level.toLowerCase()}</Badge>;
export const pct = (v: number, good: number, warn: number): Tone => (v >= good ? 'green' : v >= warn ? 'amber' : 'red');

/** Wirkungs-Chips aus Hinweistexten („Kasse −120 €, Moral +8“): Geld 💶, Ruf ⭐, Team 👥, Zeit ⏱ – grün/rot nach Vorzeichen. */
export function Impact({ text }: { text: string }) {
  const parts = text.split(/,\s*|;\s*/).filter(Boolean);
  const icon = (p: string) => (/€|Kasse|Bußgeld|Rechnung|Preis|Nachlass|Prämie/i.test(p) ? '💶' : /Ruf|Reputation/i.test(p) ? '⭐' : /Klima|Moral|Treue|Team|Erschöpf|Stress/i.test(p) ? '👥' : /Zeit|Tag|Woche|Nachkontrolle/i.test(p) ? '⏱' : /Kunde|Zufriedenheit|Beziehung|Partner/i.test(p) ? '🤝' : '');
  return (
    <span className="flex flex-wrap gap-1">
      {parts.map((p, i) => {
        const neg = /[−-]\s?\d|sinkt|sinken|riskant|kostet|Risiko|höher|doppelt|schlecht/i.test(p) && !/Erschöpfung stark −|Erschöpfung −|Bußgeld .*−|Stress −/i.test(p);
        const pos = /\+\s?\d|steigt|steigen|halbiert|günstiger|Auflagen erfüllt/i.test(p) || /Erschöpfung (stark )?−|Bußgeld.*(−\d|halbiert)/i.test(p);
        const tone: Tone = pos && !neg ? 'green' : neg && !pos ? 'red' : 'slate';
        return <Badge key={i} tone={tone}>{icon(p) ? `${icon(p)} ` : ''}{p}</Badge>;
      })}
    </span>
  );
}
export { AppSelect } from './AppSelect';
