import { Avatar } from './Visuals';
import { FACE_OPTIONS, faceFrom, normalizeFace, type FaceSpec } from '../engine/people';
import { Btn, Field } from './ui';
import { AppSelect } from './AppSelect';

const SEL = ({ label, value, opts, onChange }: { label: string; value: number; opts: readonly string[]; onChange: (v: number) => void }) => (
  <Field label={label}><AppSelect className="field" value={value} onChange={(e) => onChange(+e.target.value)}>{opts.map((o, i) => <option key={i} value={i}>{o}</option>)}</AppSelect></Field>
);
/** Gesichts-Editor (Gründer): Vorschau + Auswahl der Merkmale, „Zufällig“ würfelt neu. */
export default function FaceEditor({ name, face, onChange }: { name: string; face: FaceSpec | null; onChange: (f: FaceSpec) => void }) {
  const f = normalizeFace(face, name, 34);
  const set = (p: Partial<FaceSpec>) => onChange({ ...f, ...p });
  const dice = () => onChange(faceFrom(`${name}:${Math.random()}`, 34));
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="flex shrink-0 flex-col items-center gap-2"><Avatar name={name} face={f} neutral size={96} age={34} /><Btn size="sm" tone="ghost" onClick={dice}>🎲 Zufällig</Btn></div>
      <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
        <SEL label="Hautton" value={f.skin} opts={FACE_OPTIONS.skin.map((_, i) => `Ton ${i + 1}`)} onChange={(v) => set({ skin: v })} />
        <SEL label="Frisur" value={f.hairStyle} opts={FACE_OPTIONS.hairStyle} onChange={(v) => set({ hairStyle: v })} />
        <SEL label="Haarfarbe" value={f.hairColor} opts={['Schwarz', 'Dunkelbraun', 'Braun', 'Blond', 'Hellblond', 'Grau', 'Rot']} onChange={(v) => set({ hairColor: v })} />
        <SEL label="Brille" value={f.glasses} opts={FACE_OPTIONS.glasses} onChange={(v) => set({ glasses: v })} />
        <SEL label="Bart" value={f.beard} opts={FACE_OPTIONS.beard} onChange={(v) => set({ beard: v })} />
        <SEL label="Uniform" value={f.outfit} opts={FACE_OPTIONS.outfitName} onChange={(v) => set({ outfit: v })} />
        <SEL label="Extra" value={f.accessory} opts={FACE_OPTIONS.accessory} onChange={(v) => set({ accessory: v })} />
        <SEL label="Gesichtsform" value={f.head} opts={['Schmal', 'Normal', 'Breit']} onChange={(v) => set({ head: v })} />
        <SEL label="Augen" value={f.eyes} opts={['Rund', 'Groß', 'Schmal']} onChange={(v) => set({ eyes: v })} />
      </div>
    </div>
  );
}
