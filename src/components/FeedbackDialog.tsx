import { useState } from 'react';
import Dialog from './Dialog';
import { Btn } from './ui';
import { useT, useLang } from '../i18n';
import { useUiStore } from '../store/useUiStore';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { SAVE_VERSION } from '../store/saves';
import { LEGAL } from '../data/legalConfig';

/** v1.41.1: Diagnose-Zeile ohne personenbezogene Daten (Version, Tag, Sprache, Theme, Bildschirmbreite). */
export function diagnoseInfo(day: number | null, lang: string, theme: string, width: number): string {
  return `Clean-Master Beta v${SAVE_VERSION} (v1.41.1) | Tag: ${day == null ? '-' : day + 1} | Sprache: ${lang} | Theme: ${theme} | Breite: ${width}px`;
}
const SUBJECT = 'Clean-Master Beta v1.41.1 – Feedback';

export default function FeedbackDialog() {
  const t = useT(); const lang = useLang();
  const open = useUiStore((s) => s.feedback); const close = useUiStore((s) => s.closeFeedback);
  const day = useGameStore((s) => (s.setup ? s.day : null)); const theme = useSettingsStore((s) => s.theme);
  const [copied, setCopied] = useState(false);
  if (!open) return null;
  const info = diagnoseInfo(day, lang, theme, typeof window === 'undefined' ? 0 : window.innerWidth);
  const mail = `mailto:${LEGAL.feedbackEmail}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(`Hallo,\n\n(Bitte beschreibe kurz, was passiert ist.)\n\n---\n${info}`)}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(info); } catch { const ta = document.createElement('textarea'); ta.value = info; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch { /* ignorieren */ } ta.remove(); }
    setCopied(true); window.setTimeout(() => setCopied(false), 2500);
  };
  return (
    <Dialog title={t('Feedback / Fehler melden')} onClose={close}>
      <div className="space-y-3 text-sm text-slate-300" data-testid="feedback-dialog">
        <p>{t('Danke fürs Testen! Beschreibe kurz, was passiert ist. Die Diagnose-Info enthält keine persönlichen Daten.')}</p>
        <a href={mail} className="block" data-testid="feedback-mail"><Btn size="lg" className="w-full">✉️ {t('Per E-Mail senden')}</Btn></a>
        <a href={LEGAL.telegramUrl} target="_blank" rel="noopener noreferrer" className="block" data-testid="feedback-telegram"><Btn size="lg" tone="ghost" className="w-full">💬 {t('Per Telegram')} ({LEGAL.telegramHandle})</Btn></a>
        <Btn size="lg" tone="ghost" className="w-full" onClick={copy} data-testid="feedback-copy">📋 {t('Diagnose-Info kopieren')}</Btn>
        <p className="break-words rounded-lg bg-slate-900/70 p-2 text-xs text-slate-400" data-testid="feedback-info">{info}</p>
        {copied && <p className="text-xs font-semibold text-emerald-500" role="status" data-testid="feedback-copied">✓ {t('Kopiert')}</p>}
      </div>
    </Dialog>
  );
}
