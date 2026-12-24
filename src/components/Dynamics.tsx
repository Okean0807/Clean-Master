import { trN } from '../i18n';
import { torchObject } from '../engine/torch';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import type { Employee, JobOffer } from '../types/game';
import Tip from './Tip';
import { SEASON_HELP } from '../engine/explain';
import { seasonOf, seasonDaysLeft, seasonImpact, seasonRhythm, nextSeason, SEASON_INFO } from '../engine/season';
import { tr, currentLang, nf } from '../i18n';
import { localizeEngine } from '../engine/incText';
import { CHALLENGE_INFO, challengeOf } from '../engine/challenges';
import { buildRetro } from '../engine/retro';
import { STYLE_INFO, type StyleId } from '../engine/style';
import { siteTraits, SITE_INFO, frustLevel, idleTalents } from '../engine/dynamics';
import { SKILL_INFO } from '../engine/skills';
import { peerStance, PEER } from '../engine/peers';
import { Badge, Bar, Btn, Card, eur } from './ui';

const sgn = (n: number) => `${n >= 0 ? '+' : '−'}${eur(Math.abs(n))}`;

/** v1.26: Bilanz des letzten Vorlaufs (Schicht/Tag/Woche). */
export function SummaryCard() {
  const m = useGameStore((x) => x.summary); if (!m) return null;
  return (
    <Card title={<span data-testid="summary-card">📊 {m.title}</span>} tone={m.cash >= 0 ? 'green' : 'amber'} right={<Badge tone={m.cash >= 0 ? 'green' : 'red'}>{sgn(m.cash)}</Badge>}>
      <div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="subcard p-2"><div className="text-slate-400">Einnahmen</div><b className="text-emerald-300">{eur(m.income)}</b></div><div className="subcard p-2"><div className="text-slate-400">Ausgaben</div><b className="text-rose-300">{eur(m.expense)}</b></div><div className="subcard p-2"><div className="text-slate-400">Netto (Kasse)</div><b>{sgn(m.cash)}</b></div></div>
      {m.billed !== undefined && <p className="mt-2 text-[0.6875rem] text-slate-400" data-testid="summary-billing">{tr(`🧾 in Rechnung gestellt ${eur(m.billed)} · 💶 bezahlt ${eur(m.paid ?? 0)} · ⏳ offen ${eur(m.open ?? 0)}`)}</p>}
      {(m.topIn.length > 0 || m.topOut.length > 0) && <p className="mt-2 text-[0.6875rem] text-slate-400">{m.topIn[0] && <>↑ {m.topIn[0].label} {eur(m.topIn[0].amount)}</>}{m.topIn[0] && m.topOut[0] ? ' · ' : ''}{m.topOut[0] && <>↓ {m.topOut[0].label} {eur(m.topOut[0].amount)}</>}</p>}
      {m.visits.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">{m.visits.slice(0, 4).map((v, i) => <li key={i} className="rounded-full bg-slate-800 px-2 py-0.5 ring-1 ring-slate-700"><span className="break-words">{v.title}</span> · <b className={v.quality >= 70 ? 'text-emerald-300' : v.quality >= 45 ? 'text-amber-300' : 'text-rose-300'}>{v.quality} %</b>{v.missed ? <span className="text-amber-300"> · {v.missed} min fehlen</span> : null}</li>)}</ul>}
      {(m.xp.length > 0 || m.levelUps.length > 0 || m.revealed.length > 0) && <div className="mt-2 text-xs"><b>🧠 Erfahrung:</b> {m.xp.map((x) => `${tr(x.name)} ${tr(x.text)}`).join(' · ')}{m.levelUps.length > 0 && <span className="text-emerald-300"> · ⭐ {m.levelUps.map((x) => tr(x)).join(' · ')}</span>}{m.revealed.length > 0 && <span className="text-sky-300"> · 🎯 {m.revealed.join(' · ')}</span>}</div>}
      {m.objects.length > 0 && <p className="mt-1 text-xs text-slate-300"><b>Objekte:</b> {m.objects.map((o) => `${o.title} ${o.from}→${o.to} %${o.why ? ` (${o.why.split(' · ').map((w) => tr(w)).join(' · ')})` : ''}`).join(' · ')}</p>}
      {m.signals.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.signals.map((x, i) => <Badge key={i} tone="amber">{x}</Badge>)}</div>}
    </Card>
  );
}

/** v1.26: Saison & Wetter. */
export function SeasonCard({ stage }: { stage: number }) {
  const s = useGameStore() as unknown as GameData; const se = seasonOf(s.day); const info = SEASON_INFO[se]; const rhythm = seasonRhythm(s); const imp = stage >= 2 ? seasonImpact(s).slice(0, 3) : [];
  return (
    <Card title={<span data-testid="season-card"><Tip title={`Jahreszeit: ${info.label}`} text={`${tr(SEASON_HELP[se]?.text ?? info.tip)} ${tr('Wirkt auf Zeit, Chemie und Ermüdung (auf 60 % abgeschwächt).')}`}><span>{info.icon} {info.label}</span></Tip> · {info.driver}</span>} subtitle={`Noch ${seasonDaysLeft(s.day)} Tage bis zum Saisonwechsel`}>
      <p className="text-xs text-slate-300">{info.tip}</p>
      <div data-testid="season-rhythm" className="mt-2 space-y-1 rounded-lg bg-slate-800/60 p-2 text-xs text-slate-200">
        <div className="flex flex-wrap items-center gap-1.5"><Badge tone="sky">{info.icon} {tr(info.label)}</Badge><span className="text-slate-400">{tr('noch')} {trN(rhythm.daysLeft, 'Tage')} · {tr('danach')} {SEASON_INFO[nextSeason(se)].icon} {tr(SEASON_INFO[nextSeason(se)].label)}</span></div>
        {rhythm.lines.map((l, i) => <div key={i}>{l.icon} {tr(l.text)}</div>)}
      </div>
      {imp.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-slate-400">{imp.map((x, i) => <li key={i}>{x.pct > 0 ? '▲' : '▼'} {x.title}: {x.pct > 0 ? '+' : ''}{x.pct} % Zeit · {x.why}</li>)}</ul>}
    </Card>
  );
}

/** v1.26: Herausforderungs-Woche (Angebot, Fortschritt, letztes Ergebnis). */
export function ChallengeCard() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const C = challengeOf(s); const cur = C.current; const last = C.history[C.history.length - 1];
  const flash = useUiStore((u) => u.flash);
  if (!cur && !last) return null;
  if (!cur) return <Card title={<span data-testid="challenge-card">🎯 Herausforderungen</span>} tone={last!.status === 'WON' ? 'green' : 'slate'}><p className="text-xs text-slate-300">Zuletzt: {CHALLENGE_INFO[last!.id].icon} {CHALLENGE_INFO[last!.id].label} – {last!.status === 'WON' ? `gemeistert (+${eur(last!.reward ?? 0)})` : last!.status === 'LOST' ? 'verfehlt' : 'übersprungen'}{last!.result ? ` · ${last!.result}` : ''}. Gemeistert {C.won} · verfehlt {C.lost}.</p></Card>;
  const info = CHALLENGE_INFO[cur.id];
  return (
    <Card title={<span data-testid="challenge-card">{info.icon} {cur.status === 'OFFER' ? 'Herausforderung angeboten' : 'Herausforderung läuft'}: {info.label}</span>} tone="violet" right={<Badge tone="violet">{cur.status === 'OFFER' ? `bis Tag ${cur.offerUntil + 1}` : `noch ${Math.max(0, cur.end - s.day + 1)} Tage`}</Badge>}>
      <p className="text-sm text-slate-200">{info.plain}</p>
      <ul className="mt-1 list-disc pl-5 text-xs text-slate-300">{info.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      <p className="mt-1 text-xs"><b>Ziel:</b> {info.goal} <b className="ml-1">Belohnung:</b> {info.reward}</p>
      {cur.status === 'RUN' && <p className="mt-1 text-xs text-sky-300">Stand: {cur.id === 'PRUEFWELLE' ? `${cur.complaints} Beschwerde(n)` : cur.id === 'MATERIAL' || cur.id === 'SPITZE' ? `${nf(cur.chem, 1)} von ${cur.cap ?? 0} L Chemie${cur.id === 'SPITZE' ? ` · ${cur.complaints} Beschwerde(n)` : ''}` : 'Plan halten'}</p>}
      {cur.status === 'OFFER' && <div className="mt-2 grid grid-cols-2 gap-2"><Btn onClick={() => { const r = s.acceptChallenge(); flash?.(r.message); }} data-testid="challenge-accept">Annehmen</Btn><Btn tone="ghost" onClick={() => { const r = s.skipChallenge(); flash?.(r.message); }} data-testid="challenge-skip">Überspringen</Btn></div>}
    </Card>
  );
}

/** v1.26: Rückblick („Geschichte eines Erfolgs/Scheiterns“). */
export function RetroCard({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const s = useGameStore() as unknown as GameData; const r = buildRetro(s);
  return (
    <details className="card p-3 text-sm" open={defaultOpen} data-testid="retro-card">
      <summary className="cursor-pointer font-semibold">{r.title} <span className="text-xs font-normal text-slate-400">· Tag {r.days + 1}</span></summary>
      <div className="mt-2 space-y-2">
        {r.story.map((p, i) => { const m = /^Die riskanteste Entscheidung: (.*) \(Tag (\d+)\)\.$/.exec(p); return <p key={i} className="text-slate-200">{m ? tr('Die riskanteste Entscheidung: {x} (Tag {d}).', { x: tr(localizeEngine(currentLang(), m[1])), d: m[2] }) : tr(p)}</p>; })}
        {r.income.length > 0 && <div><div className="text-xs font-semibold text-slate-400">Woher das Geld kam</div>{r.income.map((x) => <Bar key={x.label} value={x.share} tone="emerald" label={`${x.icon} ${x.label}`} right={`${x.share} % · ${eur(x.amount)}`} height="h-1.5" />)}</div>}
        {r.pillars.length > 0 && <div><div className="text-xs font-semibold text-slate-400">Stützen des Teams</div><ul className="space-y-0.5 text-xs">{r.pillars.map((p) => <li key={p.name}>🏅 <b>{p.name}</b> – {p.text}</li>)}</ul></div>}
        {r.risks.length > 0 && <div><div className="text-xs font-semibold text-slate-400">Riskanteste Entscheidungen</div><ul className="space-y-0.5 text-xs">{r.risks.map((x, i) => <li key={i}>⚠ Tag {x.day + 1}: {x.text}</li>)}</ul></div>}
        {r.highlights.length > 0 && <div><div className="text-xs font-semibold text-slate-400">Glanzpunkte</div><ul className="space-y-0.5 text-xs">{r.highlights.map((x, i) => <li key={i}>✨ Tag {x.day + 1}: {x.text}</li>)}</ul></div>}
        <div><div className="text-xs font-semibold text-slate-400">Was du mitnimmst</div><ul className="list-disc pl-5 text-xs">{r.lessons.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </div>
    </details>
  );
}

/** v1.26: Führungsstil wählen (Karriere-Weggabelung). */
export function StylePicker({ value, onChange }: { value: StyleId | null; onChange: (v: StyleId) => void }) {
  return (
    <div className="subcard p-3 text-xs" data-testid="style-picker" role="radiogroup" aria-label="Führungsstil">
      <b className="text-sm">🧭 Wähle deinen Führungsstil</b>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {(Object.keys(STYLE_INFO) as StyleId[]).map((id) => { const i = STYLE_INFO[id]; return (
          <button key={id} type="button" role="radio" aria-checked={value === id} data-testid={`style-${id}`} onClick={() => onChange(id)} className={`rounded-lg border p-2 text-left ${value === id ? 'border-accent-500 bg-slate-800' : 'border-slate-700 bg-slate-900'}`}>
            <div className="font-semibold">{i.icon} {i.label}</div><div className="text-slate-400">{i.short}</div>
            <ul className="mt-1 text-emerald-300">{i.pros.map((p) => <li key={p}>＋ {p}</li>)}</ul><ul className="text-rose-300">{i.cons.map((p) => <li key={p}>－ {p}</li>)}</ul>
          </button>); })}
      </div>
    </div>
  );
}

/** v1.26: Objektleiter – Nachbar-Leiter und Führungsstil. */
export function PeerCard() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const b = s.boss; if (!b) return null; const flash = useUiStore((u) => u.flash);
  const peers = b.peers ?? []; const cd = Math.max(0, PEER.aidCool - (s.day - (b.aidDay ?? -99)));
  return (
    <Card title={<span data-testid="peer-card">🤝 Nachbar-Bereiche</span>} subtitle="Hilfe, Neid und Zusammenarbeit wirken auf Vertrauen und Wochen-KPI.">
      {s.style && <p className="mb-2 text-xs"><Badge tone="violet">{STYLE_INFO[s.style.id].icon} {STYLE_INFO[s.style.id].label}</Badge></p>}
      {peers.length === 0 && <p className="text-xs text-slate-400">Die Nachbar-Leiter lernst du nach der ersten Wochenprüfung kennen.</p>}
      <ul className="space-y-2">{peers.map((p) => { const st = peerStance(p.rel); return (
        <li key={p.id} className="subcard p-2 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><span><b>{p.name}</b> · {p.area}</span><Badge tone={st === 'VERBUENDET' ? 'green' : st === 'RIVALE' ? 'red' : 'slate'}>{st === 'VERBUENDET' ? 'Verbündet' : st === 'RIVALE' ? 'Rivale' : 'Neutral'}</Badge></div>
          <Bar value={Math.max(0, Math.min(100, (p.rel + 100) / 2))} tone={st === 'RIVALE' ? 'rose' : st === 'VERBUENDET' ? 'emerald' : 'sky'} label={`Verhältnis ${Math.round(p.rel)}`} height="h-1.5" />
          <div className="mt-1 flex items-center justify-between gap-2"><span className="text-slate-500">geholfen {p.helped}× · um Hilfe gebeten {p.asked}×</span><Btn size="sm" tone="ghost" disabled={cd > 0} onClick={() => { const r = s.askPeer(p.id); flash?.(r.message, r.ok ? 'green' : 'amber'); }} data-testid={`peer-aid-${p.id}`}>{cd > 0 ? `Aushilfe in ${cd} T` : 'Aushilfe anfragen'}</Btn></div></li>); })}</ul>
    </Card>
  );
}

/** v1.26: Eigenheiten eines Objekts (Chips). */
export function SiteChips({ offer, torch }: { offer: Pick<JobOffer, 'clientName' | 'segment' | 'serviceType'>; torch?: { pass: number; fail: number } }) {
  const t = siteTraits(offer); const tb = torchObject(offer); if (!t.length && !tb) return null;
  return <span className="inline-flex flex-wrap gap-1" data-testid="site-chips">{tb && <Badge tone={torch && torch.fail > torch.pass ? 'red' : 'amber'} title="Strenge Abnahme mit Taschenlampe: jeder Raum ≥ 62 %. Bestehen = Ruf +0,9, Durchfallen = Zufriedenheit −16.">🔦 Taschenlampe{torch && (torch.pass || torch.fail) ? ` ${torch.pass}✔/${torch.fail}✖` : ''}</Badge>}{t.map((x) => <Badge key={x} tone="violet" title={`${SITE_INFO[x].plain} Nötig: ${SITE_INFO[x].need}`}>{SITE_INFO[x].icon} {SITE_INFO[x].label}</Badge>)}</span>;
}

/** v1.26: Stimmungs-Hinweis eines Mitarbeiters (Frust/Talent). */
export function FrustChip({ emp, day }: { emp: Employee; day: number }) {
  const lv = frustLevel(emp); const idle = idleTalents({ day }, emp); if (lv === 'RUHIG' && !emp.bloomed) return null;
  return <span className="inline-flex flex-wrap gap-1" data-testid={`frust-${emp.id}`}>{lv !== 'RUHIG' && <Badge tone={lv === 'FRUSTRIERT' ? 'red' : 'amber'} title={idle.length ? `Hohes Talent bei ${SKILL_INFO[idle[0]].label} liegt brach – ein passender Auftrag lässt die Person aufblühen.` : 'Unterfordert'}>{lv === 'FRUSTRIERT' ? '😤 frustriert' : '😶 unterfordert'}</Badge>}{!!emp.bloomed && <Badge tone="green" title="Im Talentfeld eingesetzt und aufgeblüht">🌱 {emp.bloomed}×</Badge>}</span>;
}

/** Suchzeile mit Zähler (Listen). */
export function SearchBar({ value, onChange, placeholder, testid, count, total }: { value: string; onChange: (v: string) => void; placeholder: string; testid: string; count?: number; total?: number }) {
  const [focus, setFocus] = useState(false); void focus;
  return (
    <div className="flex items-center gap-2"><input type="search" className="field w-full" value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocus(true)} placeholder={placeholder} aria-label={placeholder} data-testid={testid} />
      {value && <button type="button" className="rounded bg-slate-700 px-2 py-1 text-xs" aria-label="Suche löschen" onClick={() => onChange('')}>✕</button>}
      {count !== undefined && total !== undefined && <span className="shrink-0 text-[0.6875rem] text-slate-400">{count}/{total}</span>}
    </div>
  );
}

/** v1.27: kompakte Filter-Chips (zusammen mit SearchBar = FilterBar). */
export function FilterChips<T extends string>({ value, onChange, options, testid }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; testid: string }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Filter" data-testid={testid}>
      {options.map(([k, l]) => <button key={k} type="button" onClick={() => onChange(k)} data-testid={`${testid}-${k}`} className={`min-h-[32px] rounded-lg px-2.5 text-xs ring-1 ${value === k ? 'bg-sky-700 text-white ring-sky-500' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{l}</button>)}
    </div>
  );
}
