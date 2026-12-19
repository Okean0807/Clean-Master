import { Sprite } from './Sprite';
import type { CertificateType } from '../types/game';
import { CERT_LABEL, COURSE_BY_CERT } from '../engine/training';
import { Badge } from './ui';

/** Zertifikate als Plaketten mit Symbol; `hide` blendet das Basis-Zertifikat aus (Standard). */
export function CertBadges({ certs, hideBasis = true, plain = false }: { certs: CertificateType[]; hideBasis?: boolean; plain?: boolean }) {
  const list = certs.filter((c) => !(hideBasis && c === 'BASIS'));
  if (!list.length) return null;
  return <><Sprite name="zertifikat" size={20} />{list.map((c) => <Badge key={c} tone="sky" plain={plain} title={COURSE_BY_CERT[c]?.effects.join(' · ') ?? CERT_LABEL[c].label}>{CERT_LABEL[c].icon} {CERT_LABEL[c].label}</Badge>)}</>;
}
