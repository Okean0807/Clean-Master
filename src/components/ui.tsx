import type { ReactNode } from 'react';
import { GLOSSARY } from '../data/catalog';

export const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

export function Card({ title, children, right }: { title?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-slate-100">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Btn({ children, onClick, disabled, tone = 'primary', className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'primary' | 'ghost' | 'danger'; className?: string }) {
  const tones = { primary: 'bg-emerald-600 hover:bg-emerald-500 text-white', ghost: 'bg-slate-800 hover:bg-slate-700 text-slate-200', danger: 'bg-rose-700 hover:bg-rose-600 text-white' };
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`rounded px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function Bar({ value, tone = 'emerald' }: { value: number; tone?: 'emerald' | 'amber' | 'rose' | 'sky' }) {
  const colors = { emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500', sky: 'bg-sky-500' };
  return (
    <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
      <div className={`h-full ${colors[tone]}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Term({ k }: { k: keyof typeof GLOSSARY | string }) {
  return <abbr title={GLOSSARY[k] ?? ''} className="cursor-help underline decoration-dotted">{k}</abbr>;
}

export const Badge = ({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'green' | 'red' | 'amber' | 'sky' }) => {
  const t = { slate: 'bg-slate-800 text-slate-300', green: 'bg-emerald-900 text-emerald-300', red: 'bg-rose-900 text-rose-300', amber: 'bg-amber-900 text-amber-300', sky: 'bg-sky-900 text-sky-300' };
  return <span className={`rounded px-1.5 py-0.5 text-xs ${t[tone]}`}>{children}</span>;
};
