import { tr } from "../i18n";
import { nf } from '../i18n';
import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { notify } from '../store/notify';
import { useGameStore } from '../store/useGameStore';
import type { GameData } from '../types/state';
import { useUiStore } from '../store/useUiStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/guide';
import { CHANNEL_LABEL, isAsk, type Channel, type Message } from '../engine/commsCore';
import { strikeRisk, TARIFF_STEP } from '../engine/union';
import { aidCost, aidPartners } from '../engine/partnerDeal';
import { Badge, Bar, Btn, Card, Empty, Impact, PageHeader, pct, toneEdge, type Tone } from './ui';
import Hint from './Hint';
import { WD_SHORT, dateOf } from '../engine/realCalendar';

const CH_TONE: Record<Channel, Tone> = { TEAM: 'sky', B2B: 'green', MARKT: 'slate', UNION: 'amber' };
type Filter = 'ALL' | Channel;

/** v1.64: „Do, 08.01. · 14:20 · Tag 4“ (alte Meldungen ohne Uhrzeit: „Do, 08.01. · Tag 4“). */
export const msgStamp = (m: Pick<Message, 'day' | 'hm'>): string => { const r = dateOf(m.day); return `${WD_SHORT[r.wd]}, ${String(r.d).padStart(2, '0')}.${String(r.m + 1).padStart(2, '0')}.${m.hm ? ` · ${m.hm}` : ''} · ${tr('Tag')} ${m.day + 1}`; };
function MessageCard({ m, day }: { m: Message; day: number }) {
  const s = useGameStore(useShallow((x) => ({ resolveMessage: x.resolveMessage })));
  const setTab = useUiStore((x) => x.setTab);
  const [note, setNote] = useState('');
  const left = m.expiresDay !== undefined ? Math.max(0, m.expiresDay - day) : null;
  const urgent = left !== null && left <= 1;
  const act = (id: string) => { const r = s.resolveMessage(m.id, id); setNote(r.message); if (!r.ok) notify(r.message, r.ok); };
  return (
    <Card tone={urgent ? 'red' : isAsk(m) ? CH_TONE[m.channel] : undefined} className="overflow-hidden">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-lg" aria-hidden>{m.icon}</span><h2 className="mr-1 text-[0.9375rem] font-semibold">{tr(m.title)}</h2>
        <Badge tone={CH_TONE[m.channel]}>{CHANNEL_LABEL[m.channel].icon} {m.from}</Badge>
        {left !== null && <Badge tone={urgent ? 'red' : 'slate'}>{left === 0 ? 'läuft heute ab' : `noch ${left} Tag${left > 1 ? 'e' : ''}`}</Badge>}
        {!m.read && <Badge tone="violet">{tr('neu')}</Badge>}
      </div>
      <div className="mb-1 text-[0.6875rem] text-slate-500" data-testid="msg-time">{msgStamp(m)}</div>
      <p className="mb-2 text-sm text-slate-300">{tr(m.text)}</p>
      {isAsk(m) && (
        <div className="grid gap-2 sm:grid-cols-2">
          {m.actions.map((a) => (
            <div key={a.id} className="subcard flex flex-col gap-1.5 p-2">
              <Btn onClick={() => act(a.id)} tone={a.tone === 'bad' ? 'ghost' : 'primary'} className="w-full justify-start text-left">{a.label}</Btn>
              {a.hint && <Impact text={a.hint} />}
            </div>
          ))}
        </div>
      )}
      {m.go && <div className="mt-2"><Btn size="sm" tone="ghost" onClick={() => setTab(m.go!)}>Öffnen →</Btn></div>}
      {note && <div className="mt-2 text-xs text-emerald-300" role="status">{note}</div>}
    </Card>
  );
}

function UnionCard() {
  const s = useGameStore();
  const u = s.union; const { risk, parts } = strikeRisk(s);
  return (
    <Card title="✊ Gewerkschaft & Tarif" subtitle="Beziehung, Streik-Risiko und gezahlte Zuschläge" tone={risk >= 60 ? 'red' : risk >= 35 ? 'amber' : undefined}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Bar label={<>Beziehung<Hint title="Beziehung" text="Gute Beziehung macht Tarifverhandlungen leichter. Sie wächst durch Entgegenkommen und sinkt bei Ablehnung." /></>} right={`${Math.round(u.relation)} %`} value={u.relation} tone={pct(u.relation, 55, 35)} />
        <Bar label={<>Streik-Risiko<Hint title="Streik-Risiko" text="Setzt sich aus Branchendruck, Betriebsklima, überlasteten Mitarbeitern und Tarifzugeständnissen zusammen. Ab 60 % droht ein Warnstreik." /></>} right={`${risk} %`} value={risk} tone={risk >= 60 ? 'rose' : risk >= 35 ? 'amber' : 'emerald'} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        <Badge tone="slate">{tr(`📜 Tarifstufen ${u.tariffSteps}`)}</Badge>
        <Badge tone={u.wageBonus > 0 ? 'amber' : 'slate'}>{tr(`💶 Zuschlag +${nf(u.wageBonus, 2).replace('.', ',')} €/h (Stufe ≈ ${nf(TARIFF_STEP, 2).replace('.', ',')} €)`)}</Badge>
        {u.strikes > 0 && <Badge tone="red">🚩 Streiks bisher {u.strikes}</Badge>}
      </div>
      <details className="mt-2 text-xs text-slate-400"><summary className="cursor-pointer text-sky-400">Woraus setzt sich das Risiko zusammen?</summary>
        <ul className="mt-1 space-y-0.5">{parts.map((p) => <li key={p.label} className="flex justify-between gap-2"><span>{p.label}</span><b className={p.value > 0 ? 'text-amber-300' : 'text-emerald-300'}>{p.value >= 0 ? '+' : ''}{p.value.toFixed(0)}</b></li>)}</ul>
      </details>
    </Card>
  );
}

/** v1.64: Aushilfe nur über einen konkreten, unterzeichneten Partner (Vertrag mit Format Aushilfe/Beides); Preis nach Teamgröße, Abklingzeit je Partner. */
function AidCard() {
  const g = useGameStore((x) => x) as unknown as GameData; const req = useGameStore((x) => x.requestAid); const list = aidPartners(g); const cost = aidCost(g);
  return (
    <Card title="🤝 Aushilfe von Partnerfirma" subtitle="Entlastung für ein überlastetes Team">
      {list.length === 0 ? (
        <div data-testid="aid-none"><p className="mb-2 text-xs text-slate-400">Kein aktiver Partner – Aushilfe gibt es nur über einen unterzeichneten Rahmenvertrag (Format Aushilfe oder Beides).</p>
          <Btn className="w-full" data-testid="aid-find" onClick={() => useUiStore.getState().goAdmin('partner')}>Partnerfirma suchen →</Btn></div>
      ) : (
        <div className="space-y-2" data-testid="aid-list">
          <p className="text-xs text-slate-400">{tr('Der Partner übernimmt Arbeit: Erschöpfung −20 im ganzen Team. Preis nach Teamgröße ({cost} €).', { cost })}</p>
          {list.map((p) => (
            <div key={p.id} className="subcard flex items-center justify-between gap-2 p-2" data-testid={`aid-${p.id}`}>
              <span className="min-w-0 break-words text-sm">{p.name}</span>
              <Btn disabled={p.left > 0} data-testid={`aid-req-${p.id}`} onClick={() => { const r = req(p.id); notify(r.message, r.ok); }}>{p.left > 0 ? `Wieder in ${p.left} Tagen` : `Anfragen · ${cost} €`}</Btn>
            </div>
          ))}
          <Impact text={`Kosten ${cost} €, Erschöpfung −20, Beziehung +4 (nur zu diesem Partner)`} />
        </div>
      )}
    </Card>
  );
}
export default function CommsView() {
  const s = useGameStore(useShallow((x) => ({ comms: x.comms, day: x.day, markCommsRead: x.markCommsRead, requestAid: x.requestAid, world: x.world })));
  const guidance = useSettingsStore((x) => x.guidance);
  const stage = stageOf(s.day, guidance);
  const [filter, setFilter] = useState<Filter>('ALL');
  useEffect(() => { const t = setTimeout(() => s.markCommsRead(), 600); return () => clearTimeout(t); }, [s.comms.inbox.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const inbox = s.comms.inbox;
  const list = inbox.filter((m) => filter === 'ALL' || m.channel === filter).sort((a, b) => (isAsk(b) ? 1 : 0) - (isAsk(a) ? 1 : 0) || (a.expiresDay ?? 999) - (b.expiresDay ?? 999) || b.day - a.day);
  const chans = (['TEAM', 'B2B', 'MARKT', 'UNION'] as Channel[]).filter((c) => c !== 'UNION' || stage >= 3);
  return (
    <div>
      <PageHeader title="💬 Kommunikation" hint="Nachrichten von Team, anderen Firmen und der Gewerkschaft. Anfragen haben eine Frist – antwortest du nicht, passiert die Standard-Reaktion.">Hier laufen Gespräche im Team, Anfragen anderer Firmen und Gewerkschafts-Themen zusammen. Ein Klick auf eine Antwort genügt.</PageHeader>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label={tr("Nachrichten filtern")}>
        {(['ALL', ...chans] as Filter[]).map((f) => {
          const n = inbox.filter((m) => (f === 'ALL' || m.channel === f) && isAsk(m)).length;
          return <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-sm ${filter === f ? 'bg-accent-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>{f === 'ALL' ? '📨 Alle' : `${CHANNEL_LABEL[f].icon} ${CHANNEL_LABEL[f].label}`}{n > 0 && <span className="ml-1.5 rounded-full bg-violet-600 px-1.5 text-[0.625rem] font-bold text-white">{n}</span>}</button>;
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {list.length === 0 && <Card><Empty icon="💤">Keine Nachrichten. Gespräche im Team, Anfragen von Partnerfirmen und Gewerkschaftsthemen erscheinen hier.</Empty></Card>}
          {list.map((m) => <MessageCard key={m.id} m={m} day={s.day} />)}
        </div>
        <div className="space-y-4">
          {stage >= 3 && s.day >= 12 && <UnionCard />}
          {stage >= 3 && <AidCard />}
          {s.comms.history.length > 0 && (
            <Card title="Verlauf" subtitle="Deine letzten Entscheidungen">
              <ul className="space-y-1.5 text-xs">{s.comms.history.slice(0, 8).map((h, i) => <li key={i} className={`border-l-2 pl-2 ${toneEdge('slate')}`}><b>Tag {h.day + 1}: {h.title}</b><div className="text-slate-400">{h.choice} → {h.effect}</div></li>)}</ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
