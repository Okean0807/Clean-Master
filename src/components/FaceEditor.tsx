import { Avatar } from './Visuals';
import { normalizeFace, type FaceSpec } from '../engine/people';
import { founderChoices, portraitFor } from '../engine/portraitPick';
import { Btn } from './ui';
import { tr } from '../i18n';

/** Porträt-Auswahl (Gründer): passende Bilder des Geschlechts, „Zufällig“ springt zum nächsten. */
export default function FaceEditor({ name, face, onChange }: { name: string; face: FaceSpec | null; onChange: (f: FaceSpec) => void }) {
  const f = normalizeFace(face, name, 34);
  const opts = founderChoices(name, 34);
  const cur = f.portrait ?? portraitFor({ seed: name, name, age: 34, role: 'OWNER' }).id;
  const pick = (id: string) => onChange({ ...f, portrait: id });
  const next = () => { const i = opts.findIndex((p) => p.id === cur); pick(opts[(i + 1) % Math.max(1, opts.length)]?.id ?? cur); };
  return (
    <div className="flex flex-col gap-3 sm:flex-row" data-testid="portrait-picker">
      <div className="flex shrink-0 flex-col items-center gap-2"><Avatar name={name} face={f} neutral size={96} age={34} personRole="OWNER" /><Btn size="sm" tone="ghost" onClick={next} data-testid="portrait-next">{tr('🎲 Zufällig')}</Btn></div>
      <div className="grid flex-1 grid-cols-4 gap-2 sm:grid-cols-6" role="listbox" aria-label={tr('Porträt wählen')}>
        {opts.map((p) => (
          <button key={p.id} type="button" role="option" aria-selected={p.id === cur} data-testid={`portrait-opt-${p.id}`} onClick={() => pick(p.id)} className={`overflow-hidden rounded-full ring-2 ${p.id === cur ? 'ring-accent-500' : 'ring-transparent opacity-80 hover:opacity-100'}`}>
            <img src={p.src} alt="" width={64} height={64} loading="lazy" decoding="async" className="aspect-square w-full object-cover object-top" />
          </button>
        ))}
      </div>
    </div>
  );
}
