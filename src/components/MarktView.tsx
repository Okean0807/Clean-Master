import { liveCompetitors } from '../engine/competitors';
import { COMPETITORS } from '../data/catalog';
import { checkBuyout } from '../engine/tenderEngine';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn, Card, Term, eur } from './ui';

const TIER = { DUMPING: 'Dumping', SUB_PARTNER: 'Subunternehmer', FAMILIENBETRIEB: 'Familienbetrieb', SPEZIALIST: 'Spezialist', KONZERN: 'Konzern' } as const;

export default function MarktView() {
  const s = useGameStore();
  return (
    <Card title="Konkurrenz & Übernahmen (M&A)">
      <p className="mb-3 text-xs text-slate-500">Übernommene Firmen scheiden aus Ausschreibungen aus, liefern 50 % ihres Monatsgewinns und arbeiten als <Term k="Subunternehmer" /> für nur 10 % Abzug. Dumping-Firmen zu kaufen schadet dem Ruf.</p>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="text-left text-slate-400"><th>Firma</th><th>Typ</th><th>Spezialgebiet</th><th>MA</th><th>Ruf</th><th>Preis ×</th><th>Gewinn/M</th><th>Sub-Abzug</th><th /></tr></thead>
        <tbody>
          {liveCompetitors(s).map((f) => {
            const base = COMPETITORS.find((x) => x.id === f.id)!;
            const mood = s.market[f.id]?.mood;
            const grudge = s.market[f.id]?.grudge ?? 0;
            const arrow = (a: number, b: number) => (a > b ? ' ▲' : a < b ? ' ▼' : '');
            const owned = s.ownedFirms.includes(f.id);
            const chk = checkBuyout(s, f.id);
            return (
              <tr key={f.id} className={`border-t border-slate-800 ${f.acquiredBy ? 'opacity-50' : ''}`}>
                <td className="py-1.5 font-medium">{f.name}</td><td>{TIER[f.tier]}</td><td>{f.specialty}</td><td>{f.employeesCount}</td><td>{f.reputation}{arrow(f.reputation, base.reputation)}</td><td>{f.priceMultiplier}{arrow(f.priceMultiplier, base.priceMultiplier)}{!f.acquiredBy && mood === 'AGGRESSIV' && <span className="ml-1"><Badge tone="red">Preiskampf</Badge></span>}{!f.acquiredBy && grudge > 0 && <span className="ml-1"><Badge tone="amber">Groll {grudge}</Badge></span>}</td><td>{eur(f.monthlyProfit)}</td>
                <td>{f.canActAsSubcontractor ? `${owned ? 10 : f.subcontractorCutPercent} %` : '–'}</td>
                <td className="text-right">{f.acquiredBy ? <Badge tone="slate">von {liveCompetitors(s).find((x) => x.id === f.acquiredBy)?.name} übernommen</Badge> : owned ? <Badge tone="green">in Besitz</Badge> : <Btn disabled={!chk.ok} onClick={() => { const r = s.buyFirm(f.id); if (!r.ok) alert(r.message); }}>{eur(f.buyoutPrice)}</Btn>}{!owned && !f.acquiredBy && !chk.ok && <div className="text-xs text-slate-500">{chk.reason}</div>}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
    </Card>
  );
}
