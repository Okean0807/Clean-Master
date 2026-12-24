import { trN } from '../i18n';
import { Badge } from './ui';
import { FORM_LABEL, MIDIJOB, lgOf } from '../data/tarifRtv';
import { ECON } from '../engine/simulation';
import { CERT_LABEL, certDaysLeft, expiringCerts } from '../engine/training';
import { azubiYear } from '../engine/ausbildung';
import { useT } from '../i18n';
import type { Employee } from '../types/game';

/** Beschäftigungsform für die Anzeige: Minijob · Midijob · Teilzeit · Vollzeit · Werkstudent · Azubi … */
export function formLabelOf(e: Employee): string {
  if (e.form) return FORM_LABEL[e.form];
  if (e.employmentType === 'INHABER') return 'Inhaber'; if (e.employmentType === 'MINIJOB') return 'Minijob'; if (e.employmentType === 'VORARBEITER') return 'Vorarbeiter'; if (e.employmentType === 'VOLLZEIT') return 'Vollzeit';
  const m = e.hourlyGross * ECON.guaranteedHours.TEILZEIT; return m > MIDIJOB.min && m <= MIDIJOB.max ? 'Midijob' : 'Teilzeit';
}
/** v1.56: Mitarbeiter-Karte – LG, Beschäftigungsform, gültige Zertifikate mit Ablauf-Warnung. */
export function EmpBadges({ e, day }: { e: Employee; day: number }) {
  const t = useT(); const soon = expiringCerts(e, day);
  const dated = Object.keys(e.certExp ?? {}).length;
  return (
    <span className="flex flex-wrap items-center gap-1" data-testid={`emp-badges-${e.id}`}>
      {e.employmentType !== 'INHABER' && <Badge tone="violet" title={t('Entgeltgruppe nach RTV Gebäudereinigung – bestimmt den Mindest-Stundenlohn für diesen Auftrag.')}>{`LG ${lgOf(e)}`}</Badge>}
      <Badge tone="slate">{t(formLabelOf(e))}{e.form === 'AZUBI' ? ` · ${azubiYear(e, day)}. ${t('Lehrjahr')}` : ''}</Badge>
      {dated > 0 && soon.length === 0 && <Badge tone="green" title={t('Befristete Zertifikate sind gültig.')}>{`✓ ${t('Zertifikate gültig')}`}</Badge>}
      {soon.map((x) => <Badge key={x.cert} tone={x.left <= 3 ? 'red' : 'amber'} title={t('Auffrischung buchen unter Weiterbildung.')}>{`⏳ ${CERT_LABEL[x.cert]?.label ?? x.cert}: ${trN(Math.max(0, x.left), 'Tage')}`}</Badge>)}
    </span>
  );
}
export const certLeft = certDaysLeft;
