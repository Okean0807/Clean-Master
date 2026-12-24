import { clientKey } from '../data/brandNames';
import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { clientOutfit, roleFromSprite } from '../engine/avatar';
import { contactOf } from '../engine/people';
import { assignPortraits, type PoolItem } from '../engine/portraitPick';
import { empSprite } from './Sprite';

/** v1.71: weist allen aktiven Personen (Team → Bewerber → Kunden) einmal pro Änderung eindeutige Porträts zu. Reine UI-Ableitung, kein Spielzustand. */
export function usePortraitPool(): void {
  const employees = useGameStore((s) => s.employees), applicants = useGameStore((s) => s.applicants), customers0 = useGameStore((s) => s.customers), contracts0 = useGameStore((s) => s.contracts), face = useGameStore((s) => s.founderFace);
  const items = useMemo(() => {
    const customers = customers0 ?? {}, contracts = contracts0 ?? [];
    const out: PoolItem[] = [];
    for (const e of employees ?? []) { const sp = empSprite(e); out.push({ seed: e.name, name: e.name, gender: e.gender, age: e.age, role: roleFromSprite(sp), outfit: sp === 'avatar_disposition' ? 'HEADSET' : 'CLEANER', fixed: sp === 'avatar_inhaber' ? face?.portrait : undefined }); }
    for (const a of applicants ?? []) out.push({ seed: a.name, name: a.name, gender: a.gender, age: a.age, role: 'NEWBIE' });
    for (const n of new Set([...Object.keys(customers), ...contracts.map((c) => c.offer.clientName)])) {
      const c = contracts.find((x) => x.offer.clientName === n); const seg = c?.offer.segment ?? customers[n]?.segment ?? 'KLEINGEWERBE'; const k = contactOf(n, seg);
      out.push({ seed: `client:${clientKey(n)}`, name: k.name, title: n, gender: k.gender, age: k.age, outfit: clientOutfit(c?.offer.serviceType, seg) });
    }
    return out;
  }, [employees, applicants, customers0, contracts0, face?.portrait]);
  assignPortraits(items);
}
