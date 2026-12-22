import { useState } from 'react';
import Dialog from './Dialog';
import { Btn } from './ui';
import { useT, useLang } from '../i18n';
import { useUiStore } from '../store/useUiStore';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { APP_VERSION } from '../data/appVersion';
import { LEGAL } from '../data/legalConfig';

/** v1.41.1: Diagnose-Zeile ohne personenbezogene Daten (Version, Tag, Sprache, Theme, Bildschirmbreite). */
export function diagnoseInfo(day: number | null, lang: string, theme: string, width: number): string {
  return `Clean-Master Beta v${APP_VERSION} | Tag: ${day == null ? '-' : day + 1} | Sprache: ${lang} | Theme: ${theme} | Breite: ${width}px`;
}
const SUBJECT = `Clean-Master Beta v${APP_VERSION} – Feedback`;

const KINDS = [{ id: 'Bug', label: '🐞 Fehler' }, { id: 'Idee', label: '💡 Idee' }, { id: 'Balance', label: '⚖️ Balance' }] as const;
type Kind = typeof KINDS[number]['id'];
const MAX_MAIL = 1400; // mailto-URLs sind begrenzt – längere Texte per „Kopieren“

export default function FeedbackDialog() {
  const t = useT(); const lang = useLang();
  const open = useUiStore((s) => s.feedback); const close = useUiStore((s) => s.closeFeedback);
  const day = useGameStore((s) => (s.setup ? s.day : null)); const theme = useSettingsStore((s) => s.theme);
  const [kind, setKind] = useState<Kind>('Bug'); const [text, setText] = useState(''); const [status, setStatus] = useState<'copied' | 'mail' | null>(null);
  if (!open) return null;
  const info = diagnoseInfo(day, lang, theme, typeof window === 'undefined' ? 0 : window.innerWidth);
  const body = `[${kind}]\n${text.trim() || '(Bitte beschreibe kurz, was passiert ist.)'}\n\n---\n${info}`;
  const mail = `mailto:${LEGAL.feedbackEmail}?subject=${encodeURIComponent(`${SUBJECT} [${kind}]`)}&body=${encodeURIComponent(body.length > MAX_MAIL ? body.slice(0, MAX_MAIL) + '…' : body)}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(body); } catch { const ta = document.createElement('textarea'); ta.value = body; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch { /* ignorieren */ } ta.remove(); }
    setStatus('copied');
  };
  return (
    <Dialog title={t('Feedback / Fehler melden')} onClose={close}>
      <div className="space-y-3 text-sm text-slate-300" data-testid="feedback-dialog">
        <p>{t('Danke fürs Testen! Beschreibe kurz, was passiert ist. Die Diagnose-Info enthält keine persönlichen Daten.')}</p>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Art des Feedbacks')}>
          {KINDS.map((k) => <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} data-testid={`feedback-kind-${k.id}`} onClick={() => setKind(k.id)} className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${kind === k.id ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-slate-600 bg-transparent'}`}>{t(k.label)}</button>)}
        </div>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setStatus(null); }} rows={5} maxLength={4000} className="field block w-full resize-y" placeholder={t('Was ist passiert? Was hast du erwartet?')} aria-label={t('Dein Feedback')} data-testid="feedback-text" />
        <a href={mail} className="block" data-testid="feedback-mail" onClick={() => setStatus('mail')}><Btn size="lg" className="w-full">✉️ {t('Per E-Mail senden')}</Btn></a>
        <Btn size="lg" tone="ghost" className="w-full" onClick={copy} data-testid="feedback-copy">📋 {t('Text + Diagnose kopieren')}</Btn>
        <a href={LEGAL.telegramUrl} target="_blank" rel="noopener noreferrer" className="block" data-testid="feedback-telegram"><Btn size="lg" tone="ghost" className="w-full">💬 {t('Per Telegram')} ({LEGAL.telegramHandle})</Btn></a>
        {status && <p className="text-xs font-semibold text-emerald-500" role="status" data-testid="feedback-status">✓ {status === 'copied' ? t('Kopiert – jetzt in E-Mail oder Telegram einfügen.') : t('Mail-Programm geöffnet. Falls nichts passiert: „Text + Diagnose kopieren“ und selbst senden.')}</p>}
        <p className="break-words rounded-lg bg-slate-900/70 p-2 text-xs text-slate-400" data-testid="feedback-info">{info}</p>
      </div>
    </Dialog>
  );
}
