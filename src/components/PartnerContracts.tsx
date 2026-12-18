import { useGameStore } from '../store/useGameStore';
import { subPartners } from '../engine/subContract';
import { Badge, Btn, Card } from './ui';
import { tr } from '../i18n';
import { notify } from '../store/notify';
import { confirmThen } from './ConfirmModal';
import { eur } from './ui';

/** Büro → Verwaltung → Partner: Subunternehmer-Rahmenverträge (v1.53.1). */
export default function PartnerContracts() {
  const s = useGameStore(); const sign = useGameStore((x) => x.signSubContract); const cancel = useGameStore((x) => x.cancelSubContract);
  const list = subPartners(s);
  return (
    <Card title={`🤝 ${tr('Partner & Rahmenverträge')}`} subtitle={tr('Aufträge an Subunternehmer gehen nur mit unterzeichnetem Rahmenvertrag. Der Vertrag ist kostenlos und jederzeit kündbar, solange kein Auftrag über den Partner läuft.')}>
      <div className="space-y-2" data-testid="partner-contracts">
        {list.length === 0 && <p className="text-xs text-slate-400">{tr('Noch keine Betriebe in der Stadt, die als Subunternehmer arbeiten.')}</p>}
        {list.map((f) => (
          <div key={f.id} className="subcard flex flex-wrap items-center justify-between gap-2 p-2" data-testid={`partner-${f.id}`}>
            <div className="min-w-0"><div className="text-sm font-medium">{f.name}</div><div className="text-xs text-slate-400">{tr('Partner-Abzug')} −{f.cut} %</div></div>
            <div className="flex items-center gap-2">
              <Badge tone={f.signed ? 'green' : 'amber'}>{f.signed ? tr('Vertrag aktiv') : tr('Noch kein Subunternehmer-Vertrag')}</Badge>
              {f.signed ? <Btn tone="ghost" data-testid={`partner-cancel-${f.id}`} onClick={() => { const r = cancel(f.id); notify(r.message, r.ok); }}>{tr('Kündigen')}</Btn>
                : <Btn tone="primary" data-testid={`partner-sign-${f.id}`} onClick={() => confirmThen({ title: `${tr('Rahmenvertrag abschließen?')} ${f.name}`, cost: `${tr('Kosten')}: ${eur(0)}`, lines: [`${tr('Partner-Abzug')} −${f.cut} % ${tr('vom Auftragsumsatz')}`], effects: [`${tr('Auswirkung auf die Kasse')}: ±0 €`, tr('Jederzeit kündbar, solange kein Auftrag über den Partner läuft')], okLabel: tr('Vertrag abschließen') }, () => { const r = sign(f.id); notify(r.message, r.ok); })}>{tr('Vertrag abschließen')}</Btn>}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
