import { LegalLinks } from './LegalModal';
import { tr, useLang } from '../i18n';
import { LEGAL, LANG_FX, taxOfLegal, trustOffsets, type LegalForm } from '../engine/foundation';
import { useT } from '../i18n';
import FaceEditor from './FaceEditor';
import type { FaceSpec } from '../engine/people';
import { QUALS, type QualId } from '../engine/qualification';
import { useMemo, useState } from 'react';
import type { FounderSetup, HqPremiseType, HqUpgradeId, ScenarioId } from '../types/game';
import { CAPITAL_TIERS, HQ_PREMISES, HQ_UPGRADES, SCENARIOS } from '../data/catalog';
import { TRANSPORT_OPTIONS } from '../engine/scenarios';
import { startPlan } from '../engine/startPlan';
import { resetTransientState } from '../store/freshGame';
import { readSlots } from '../store/saves';
import { SlotSaveRow } from './NewGameModal';
import { generateCity, DISTRICT_LABEL } from '../engine/cityGenerator';
import { bindRealCity, hasCityMap, DEFAULT_CITY, CITY_META, CITY_IDS } from '../engine/cityBind';
import type { District } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { MODE_INFO, BOSS_COMPANIES, BOSS_START, bossChief, type ModeId } from '../engine/hardcore';
import { BackArrow, Badge, Btn, Card, Field, Term, eur } from './ui';
import { WizardLegacy, WizardQuest } from './V158';
import { QUESTS, type QuestId } from '../data/scenarios';
import { readLegacy, prestigeReady, setLegacyPrefer, type BonusId } from '../engine/prestige';
import { useSettingsStore, GUIDANCE_LABEL, type GuidanceId } from '../store/useSettingsStore';
import { AppSelect } from './AppSelect';

const STEPS = ['Start & Hilfe', 'Gründer', 'Stadt', 'Sitz & Fuhrpark', 'Module'];
const BOSS_STEPS = ['Zentrale', 'Dein Profil', 'Einsatzgebiet'];

function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string; hint?: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={`relative min-h-[48px] rounded-lg border p-2.5 text-left text-sm transition ${value === o.v ? 'border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
          {value === o.v && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}
          <div className="pr-5 font-medium">{tr(o.label)}</div>
          {o.hint && <div className="mt-0.5 text-xs text-slate-400">{tr(o.hint)}</div>}
        </button>
      ))}
    </div>
  );
}

export default function StartWizard() { useLang();
  const tw = useT();
  const startGame = useGameStore((s) => s.startGame);
  const [seed, setSeed] = useState(0);
  const [step, setStep] = useState(0); const [expert, setExpert] = useState(false);
  const guidance = useSettingsStore((x) => x.guidance); const setSettings = useSettingsStore((x) => x.set);
  const [cityKey, setCityKey] = useState<string>(DEFAULT_CITY); const [cityRename, setCityRename] = useState('');
  const city0 = useMemo(() => generateCity(Math.random), [seed]);
  const city = useMemo(() => { const b = hasCityMap(cityKey) ? bindRealCity(city0, cityKey) : { ...city0, cityMapId: 'random', suburbs: [] as District[] }; const nm = cityRename.trim(); return nm.length >= 2 ? { ...b, cityName: nm.slice(0, 28) } : b; }, [city0, cityKey, cityRename]); // v1.70.0: echte Stadtkarte (5 Städte) oder fiktiv
  const [scenarioId, setScenarioId] = useState<ScenarioId>('FREIES_SPIEL');
  const [hard, setHard] = useState<boolean>(false);
  const [modeId, setModeId] = useState<ModeId>('KALTSTART');
  const [quest, setQuest] = useState<QuestId | null>(null); // v1.58: Szenario (null = Klassik/Endlos)
  const [legOn, setLegOn] = useState<boolean>(() => { const l = readLegacy(); return !!l.prefer && prestigeReady(l); }); const [legPick, setLegPick] = useState<BonusId[]>([]);
  const pickQuest = (q: QuestId | null) => { setQuest(q); if (q) { setScenarioId('FREIES_SPIEL'); setHard(false); } const st = q ? QUESTS[q].start : null; if (st?.capitalTier) setCap(st.capitalTier); }; // v1.62: genau ein aktiver Modus
  const pickScenario = (v: ScenarioId) => { setScenarioId(v); if (v !== 'FREIES_SPIEL') setQuest(null); };
  const pickHard = (on: boolean) => { setHard(on); if (on) { setQuest(null); setScenarioId('FREIES_SPIEL'); } };
  const [confirming, setConfirming] = useState(false);
  const boss = hard && modeId === 'OBJEKTLEITER';
  const [companyName, setCompanyName] = useState('Glanz & Gloria Gebäudeservice');
  const [bossCompany, setBossCompany] = useState(BOSS_COMPANIES[0]);
  const [founderName, setFounderName] = useState('Alex Berg');
  const [face, setFace] = useState<FaceSpec | null>(null);
  const [qual, setQual] = useState<QualId>('GESELLE'); const hasAusbildung = qual !== 'OHNE';
  const [hasExperience, setExp] = useState(false);
  const [capitalTier, setCap] = useState<FounderSetup['capitalTier']>('MITTELWEG');
  const [germanLevel, setGer] = useState<FounderSetup['germanLevel']>('B2_C1');
  const [legalForm, setLegal] = useState<LegalForm>('EU_KU'); const taxStatus = taxOfLegal(legalForm);
  const [germanyMode, setGerMode] = useState(false);
  const [hqDistrictId, setHqD] = useState('');
  const [hqPremiseType, setPrem] = useState<HqPremiseType>('GEWERBE_BOX');
  const [transport, setTransport] = useState<NonNullable<FounderSetup['transport']>>('PRIVAT_KOMBI');
  const [mods, setMods] = useState<HqUpgradeId[]>([]);

  const neutralD = [...city.districts].sort((a, b) => Math.abs(a.priceMultiplier - 1) - Math.abs(b.priceMultiplier - 1))[0]; // v1.49: Standard = neutralster Stadtteil (≈ ×1,0), kein versteckter Preisabschlag
  const districtId = city.districts.some((d) => d.id === hqDistrictId) ? hqDistrictId : neutralD.id;
  const plan = startPlan({ scenarioId, capitalTier, hqPremiseType, transport, hqUpgrades: mods, legalForm: boss ? undefined : legalForm, hard, modeId, quest }); // v1.62: eine Quelle für Fußzeile + Bestätigung
  const cashLeft = plan.cash;
  const trust = trustOffsets({ germanLevel, qualification: qual, legalForm }); const fmtOff = (n: number) => `${n > 0 ? '+' : ''}${n}`;
  const steps = boss ? BOSS_STEPS : STEPS; const last = steps.length - 1; const showAdv = expert || boss; const st = Math.min(step, last);
  const setExpertMode = (on: boolean) => { setExpert(on); if (!on) { setScenarioId('FREIES_SPIEL'); setHard(false); setCap('MITTELWEG'); setLegal('EU_KU'); setGerMode(false); setPrem('GEWERBE_BOX'); setTransport('PRIVAT_KOMBI'); setMods([]); setExp(false); setGer('B2_C1'); } };
  const effCompany = boss ? bossCompany : companyName;
  const valid = effCompany.trim().length > 2 && founderName.trim().length > 1 && (boss || cashLeft >= 0);
  const districtName = city.districts.find((d) => d.id === districtId)?.name ?? '';
  const nearName = city.districts.filter((d) => d.id !== districtId).sort((a, c) => city.travelMatrix[districtId][a.id] - city.travelMatrix[districtId][c.id])[0]?.name ?? '';
  const toggleMod = (m: HqUpgradeId) => setMods((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));

  const submit = () => {
    if (legOn) setLegacyPrefer(false);
    resetTransientState();
    startGame({
      scenarioId: hard || quest ? 'FREIES_SPIEL' : scenarioId, companyName: effCompany.trim(), founderName: founderName.trim(), face: face ?? undefined, hasAusbildung, qualification: qual, hasExperience,
      capitalTier, germanLevel, taxStatus, legalForm, germanyMode, hqDistrictId: districtId, hqPremiseType, transport, hqUpgrades: mods,
      cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix, cityMapId: city.cityMapId, suburbs: city.suburbs, legacy: legOn ? legPick : [],
    }, hard ? modeId : undefined, { quest: !hard && quest ? quest : undefined });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-3 pb-36 pt-4 sm:px-4">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{tr(`🧹 Clean-Master`)} <span className="text-emerald-400">· {boss ? tr(`Dienstantritt`) : tr(`Gründung`)}</span></h1>
          <div className="flex gap-2"><Btn tone="ghost" size="sm" onClick={() => useUiStore.getState().setDialog('saves')}>{tr(`📂 Spielstand laden`)}</Btn><Btn tone="ghost" size="sm" onClick={() => useUiStore.getState().setDialog('settings')}>{tr(`⚙️ Einstellungen`)}</Btn></div></div>
        <p className="mt-1 text-sm text-slate-400">{boss ? tr(`Drei kurze Schritte bis zu deiner Stelle als angestellter Objektleiter. Zentrale, Einsatzgebiet und Bereichsbudget stehen schon fest – so wie du sie hier siehst, startest du.`) : tr(`Fünf kurze Schritte bis zu deiner Reinigungsfirma. Alles lässt sich später im Spiel verändern – außer Szenario, Stadt und Gründerprofil.`)}</p>
        <ol className="mt-3 flex flex-wrap gap-1.5 text-xs" data-testid="wiz-steps">{steps.map((t, i) => <li key={t}><button type="button" data-testid={`wiz-step-${i}`} aria-current={i === st ? 'step' : undefined} onClick={() => setStep(i)} className={`min-h-[32px] rounded-full px-3 py-1 ring-1 ${i === st ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{i + 1} · {tw(t)}</button></li>)}</ol>
      </header>
      {st === 0 && <Card title={tw('Spielhilfe')} subtitle={tw('Wie viel führt dich das Spiel? Kannst du jederzeit in den Einstellungen ändern.')}>
        <div className="grid gap-2 sm:grid-cols-3" data-testid="wiz-guidance">{(Object.keys(GUIDANCE_LABEL) as GuidanceId[]).map((k) => <button key={k} type="button" role="radio" aria-checked={guidance === k} data-testid={`wiz-guid-${k}`} onClick={() => setSettings({ guidance: k })} className={`sel-card relative min-h-[48px] rounded-lg border p-2.5 text-left text-sm transition ${guidance === k ? 'is-on border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>{guidance === k && <span className="absolute right-2 top-2" aria-hidden>✓</span>}<div className="pr-5 font-medium">{tw(GUIDANCE_LABEL[k].label)}</div><div className="mt-0.5 text-xs opacity-80">{tw(GUIDANCE_LABEL[k].hint)}</div></button>)}</div>
        <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-lg border border-slate-700 p-2.5 text-sm"><input type="checkbox" data-testid="wiz-expert" className="mt-1 h-4 w-4 accent-emerald-500" checked={expert} onChange={(e) => setExpertMode(e.target.checked)} /><span><b>{tw('Experten-Modus: alle Optionen anzeigen')}</b><div className="text-xs text-slate-400">{!expert && <b className="text-emerald-600">✅ {tw('Empfohlen für Einsteiger')} · </b>}{expert ? tw('Alle Optionen: Szenarien, Hardcore, Rechtsform, Kapital, Sitz, Fuhrpark, Module.') : tw('Wenige Entscheidungen, sinnvolle Standardwerte (Geselle, Kleinunternehmer, Gewerbe-Box, Privat-Kombi). Häkchen setzen für alle Optionen.')}</div></span></label>
      </Card>}
      {st === 0 && !hard && !boss && <WizardQuest quest={quest} onQuest={pickQuest} />}
      {st === 0 && !boss && <WizardLegacy picked={legPick} onPick={setLegPick} on={legOn} onOn={setLegOn} />}
      {st === 0 && showAdv && <Card title={tr(`0 · Spielmodus`)} subtitle={tr(`Freie Wahl: du bestimmst Szenario und Tempo. Hardcore: fester Ablauf mit klarer Siegbedingung und Niederlage.`)}>
        <Choice value={hard ? 'H' : 'F'} onChange={(v) => pickHard(v === 'H')} options={[{ v: 'F', label: tr(`🌱 Freie Wahl`), hint: tr(`Klassisches Spiel mit frei wählbarem Szenario`) }, { v: 'H', label: tr(`🔥 Hardcore-Szenarien`), hint: tr(`Vier Herausforderungen plus Objektleiter (Angestellten-Karriere)`) }]} />
        {hard && (<div className="mt-3 space-y-3" data-testid="hardcore-picker">
          <Choice value={modeId} onChange={setModeId} options={(Object.keys(MODE_INFO) as ModeId[]).map((k) => ({ v: k, label: `${MODE_INFO[k].icon} ${tr(MODE_INFO[k].label)}`, hint: tr(MODE_INFO[k].short) }))} />
          <div className="subcard space-y-1 p-2.5 text-xs" data-testid="mode-detail">
            <div className="font-medium text-slate-200">{tr(`Besonderheiten`)}</div><ul className="list-disc pl-4 text-slate-300">{MODE_INFO[modeId].mods.map((m) => <li key={m}>{tr(m)}</li>)}</ul>
            <div className="text-emerald-300">{tr(`🏆 Sieg:`)} {tr(MODE_INFO[modeId].goal)}</div><div className="text-rose-300">{tr(`💥 Niederlage:`)} {tr(MODE_INFO[modeId].lose)}</div>
            {boss && <div className="space-y-0.5 text-sky-300" data-testid="boss-preview"><div>{tr(`🏢 Angestellt bei`)} <b>{bossCompany}</b> ({bossChief(bossCompany)} {tr(`ist deine Vorgesetzte/r).`)}</div><div>{tr(`📍 Einsatzgebiet:`)} <b>{districtName}</b>{nearName ? ` + ${nearName}` : ''} – {BOSS_START.objectsMin}–{BOSS_START.objectsMax} {tr(`Objekte mit Startteam (3 Personen).`)}</div><div>{tr(`💶 Bereichskasse zum Start:`)} <b>{eur(BOSS_START.cash)}</b> {tr(`· Materialbudget`)} {eur(BOSS_START.budget)}{tr(`/Monat. Keine eigene Firma, kein Startkapital, keine Miete.`)}</div></div>}
          </div>
        </div>)}
      </Card>}
      {st === 0 && showAdv && !hard && <Card title={tr(`1 · Szenario`)} subtitle={tr(`Bestimmt Startkapital und Ziel.`)}>
        <Choice value={(quest ? '' : scenarioId) as ScenarioId} onChange={pickScenario} options={(Object.keys(SCENARIOS) as ScenarioId[]).map((k) => ({ v: k, label: tr(SCENARIOS[k].label), hint: tr(SCENARIOS[k].description) }))} />
      </Card>}
      {st === 1 && <Card title={boss ? '2 · Dein Profil' : '2 · Gründer'} subtitle={tr(`Dein Profil bestimmt Fachwissen, Tempo und Kundenumgang.`)}>
        <div className="grid gap-3 sm:grid-cols-2">
          {boss ? <Field label={tr(`Zentrale (dein Arbeitgeber)`)}><AppSelect className="field" value={bossCompany} onChange={(e) => setBossCompany(e.target.value)} data-testid="boss-company">{BOSS_COMPANIES.map((c) => <option key={c}>{c}</option>)}</AppSelect></Field>
            : <Field label={tr(`Firmenname`)}><input className="field" value={companyName} onChange={(e) => setCompanyName(e.target.value)} /></Field>}
          <Field label={tr(`Dein Name`)}><input className="field" value={founderName} onChange={(e) => setFounderName(e.target.value)} /></Field>
        </div>
        <details className="mt-3 rounded-lg bg-slate-900/60 p-2"><summary className="cursor-pointer text-sm text-sky-400">{tr(`🎨 Aussehen des Gründers (optional)`)}</summary><div className="mt-2"><FaceEditor name={founderName} face={face} onChange={setFace} /></div></details>
        <div className="mt-3" data-testid="qual-box">
          <div className="label">{tr(`🎓 Deine Qualifikation`)}</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(QUALS) as QualId[]).map((id) => { const q = QUALS[id]; const on = qual === id; return (
              <button key={id} type="button" role="radio" aria-checked={on} data-testid={`qual-${id}`} onClick={() => setQual(id)} className={`relative rounded-lg border p-2.5 text-left text-sm transition ${on ? 'border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
                {on && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}
                <div className="pr-5 font-semibold">{q.icon} {tr(q.label)}</div>
                <div className="mt-0.5 text-xs text-slate-300">{tr(q.summary)}</div>
                <ul className="mt-1.5 space-y-0.5 text-[0.6875rem]">{q.pros.map((x) => <li key={x} className="text-emerald-300">＋ {x}</li>)}{q.cons.map((x) => <li key={x} className="text-rose-300">－ {x}</li>)}</ul>
              </button>); })}
          </div>
        </div>
        {showAdv && <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Choice value={hasExperience ? 'E' : 'N'} onChange={(v) => setExp(v === 'E')} options={[{ v: 'E', label: 'Berufserfahrung', hint: tr(`Tempo & Routine +`) }, { v: 'N', label: tr(`Keine Erfahrung`) }]} />
          <Choice value={germanLevel} onChange={setGer} options={(Object.keys(LANG_FX) as FounderSetup['germanLevel'][]).map((k) => ({ v: k, label: tr(LANG_FX[k].label), hint: tr(LANG_FX[k].hint) }))} />
          {!boss && <Choice value={germanyMode ? 'DE' : 'ST'} onChange={(v) => setGerMode(v === 'DE')} options={[{ v: 'ST', label: tw('Modus: Stadt'), hint: tw('Eine Stadt, Filialen erst ab Tag 91') }, { v: 'DE', label: tw('Modus: Ganz Deutschland'), hint: tw('Filialen in 5 Städten schon ab Tag 31') }]} />}
        </div>}
        {!boss && showAdv && <div className="mt-3" data-testid="legal-box">
          <div className="label">{tr(`🏛 Rechtsform`)}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(LEGAL) as LegalForm[]).map((id) => { const L = LEGAL[id]; const on = legalForm === id; return (
              <button key={id} type="button" role="radio" aria-checked={on} data-testid={`legal-${id}`} onClick={() => setLegal(id)} className={`relative rounded-lg border p-2.5 text-left text-sm transition ${on ? 'border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
                {on && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}
                <div className="pr-5 font-semibold">{L.icon} {tr(L.label)}</div>
                <div className="mt-0.5 text-xs text-slate-300">{tr(L.summary)}</div>
                <ul className="mt-1.5 space-y-0.5 text-[0.6875rem]">{L.pros.map((x) => <li key={x} className="text-emerald-300">＋ {x}</li>)}{L.cons.map((x) => <li key={x} className="text-rose-300">－ {x}</li>)}</ul>
              </button>); })}
          </div>
          <div className="mt-2 text-xs text-sky-300" data-testid="trust-preview">{tr(`🤝 Start-Vertrauen: Privatkunden`)} {fmtOff(trust.priv)} {tr(`· Gewerbe`)} {fmtOff(trust.biz)} {tr(`(aus Ausbildung, Sprache und Rechtsform)`)}</div>
        </div>}
        {!boss && showAdv && <div className="mt-3">
          <Choice value={capitalTier} onChange={setCap} options={(Object.keys(CAPITAL_TIERS) as FounderSetup['capitalTier'][]).map((k) => ({ v: k, label: tr(CAPITAL_TIERS[k].label), hint: `${tr('Start')}  ${eur(CAPITAL_TIERS[k].cash)}${CAPITAL_TIERS[k].debt ? ` · ${tr('Schulden')} ${eur(CAPITAL_TIERS[k].debt)}` : ''}` }))} />
        </div>}
        <p className="mt-2 text-xs text-slate-500">{tr(`Begriffe:`)} <Term k="Kleinunternehmer" /> · <Term k="Regelbesteuerung" /> · <Term k="Privatentnahme" /></p>
      </Card>}
      {st === 2 && <Card title={boss ? `3 · Einsatzgebiet in ${city.cityName}` : `3 · Stadt ${city.cityName}`} subtitle={boss ? 'Hier liegen deine Objekte (dein Stadtteil plus der nächste Nachbar).' : 'Dein Standort bestimmt die Anfahrt (Wegezeit) zu jedem Auftrag.'} right={<Btn size="sm" tone="ghost" onClick={() => setSeed((x) => x + 1)}>{tr(`🎲 Neue Stadt`)}</Btn>}>
        <div className="mb-3" data-testid="wiz-citypick">
          <div className="mb-1 text-xs font-semibold text-slate-300">🗺️ {tr(`Stadt wählen`)}</div>
          <div className="flex flex-wrap gap-1.5">
            {[...CITY_IDS.map((id) => [id, tr(CITY_META[id].name)] as const), ['random', tr('Fiktiv (Zufall)')] as const].map(([id, nm]) => <button key={id} type="button" aria-pressed={cityKey === id} data-testid={`wiz-city-${id}`} onClick={() => { setCityKey(id); setHqD(''); }} className={`rounded-full border px-3 py-1.5 text-xs ${cityKey === id ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}>{nm}</button>)}
          </div>
          {hasCityMap(cityKey) ? <p className="mt-1.5 text-xs text-slate-400" data-testid="wiz-city-preview">{tr(CITY_META[cityKey].blurb)} · {tr(`6 Stadtteile + 4 Umland-Gemeinden`)}: {CITY_META[cityKey].zones.filter((z) => z.sub).map((z) => z.name).join(', ')}</p> : <p className="mt-1.5 text-xs text-slate-400">{tr(`Zufällige fiktive Stadt ohne Karte (wie bisher).`)}</p>}
          <label className="mt-2 block text-xs text-slate-400">{tr(`Stadtname (optional)`)}<input data-testid="wiz-city-name" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100" value={cityRename} maxLength={28} placeholder={hasCityMap(cityKey) ? CITY_META[cityKey].name : ''} onChange={(e) => setCityRename(e.target.value)} /></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {city.districts.map((d) => {
            const avg = Math.round(city.districts.reduce((a, o) => a + city.travelMatrix[d.id][o.id], 0) / city.districts.length);
            return (
              <button key={d.id} type="button" aria-pressed={districtId === d.id} onClick={() => setHqD(d.id)} className={`relative rounded-lg border p-2.5 text-left text-sm transition ${districtId === d.id ? 'border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
                {districtId === d.id && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}
                <div className="font-medium">{d.name}</div>
                <div className="mt-1 flex flex-wrap gap-1"><Badge plain>{DISTRICT_LABEL[d.incomeClass]}</Badge><Badge plain tone={d.priceMultiplier >= 1.1 ? 'green' : d.priceMultiplier < 0.95 ? 'amber' : 'slate'}>{tr(`Preise ×`)}{d.priceMultiplier}</Badge><Badge plain tone="sky">{tr(`Ø Anfahrt`)} {avg} {tr(`min`)}</Badge></div>
              </button>
            );
          })}
        </div>
        {(() => { const d = city.districts.find((x) => x.id === districtId); return d && d.priceMultiplier < 0.95 ? <p className="mt-2 rounded-lg border border-amber-700 bg-amber-950/40 p-2 text-xs text-amber-200" data-testid="district-price-warn">⚠ {tr(`Preise ×`)}{d.priceMultiplier}: {tr(`In diesem Stadtteil liegen die Marktpreise unter dem Durchschnitt – deine Einnahmen pro Stunde sind entsprechend niedriger. Für einen leichteren Start wähle einen Stadtteil mit ×1,0.`)}</p> : null; })()}
        <details className="mt-3 hidden text-xs md:block"><summary className="cursor-pointer text-sky-400">{tr(`Wegezeiten-Matrix (Minuten)`)}</summary>
          <div className="subcard mt-2 max-w-full overflow-x-auto"><table className="w-full border-collapse text-xs tabular-nums">
            <thead><tr className="text-left text-slate-400"><th className="p-1.5">{tr(`von \\ nach`)}</th>{city.districts.map((d) => <th key={d.id} className="px-1 py-1.5 text-center font-semibold">{d.name.slice(0, 7)}</th>)}</tr></thead>
            <tbody>{city.districts.map((d, i) => <tr key={d.id} className={`border-t border-slate-700/30 ${i % 2 ? 'bg-slate-500/5' : ''}`}><td className="whitespace-nowrap p-1.5 font-medium">{d.name}</td>{city.districts.map((o) => <td key={o.id} className="px-1 py-1.5 text-center text-slate-400">{city.travelMatrix[d.id][o.id]}′</td>)}</tr>)}</tbody>
          </table></div>
        </details>
        <p className="mt-2 text-xs text-slate-500"><Term k="Wegezeit" /> {tr(`wird bei jedem Einsatz bezahlt, aber nicht abgerechnet.`)}</p>
      </Card>}
      {!boss && st === 3 && !showAdv && <Card title={tw('Empfohlener Sitz & Fuhrpark')} subtitle={tw('Günstig starten – später im Spiel erweitern.')}><p className="text-sm" data-testid="wiz-preset">📦 {HQ_PREMISES[hqPremiseType].label} · 🚗 {TRANSPORT_OPTIONS[transport].label}</p></Card>}
      {!boss && st === 3 && showAdv && <Card title={tr(`4 · Firmensitz & Fuhrpark`)} subtitle={tr(`Miete und Fahrzeug kosten Startkapital – mehr Platz erlaubt mehr Verträge.`)}>
        <Choice value={hqPremiseType} onChange={setPrem} options={(Object.keys(HQ_PREMISES) as HqPremiseType[]).map((k) => ({ v: k, label: HQ_PREMISES[k].label, hint: `${HQ_PREMISES[k].baseRent ? `${eur(HQ_PREMISES[k].baseRent)}/Monat` : 'keine Miete'} · max. ${HQ_PREMISES[k].maxContracts} Verträge` }))} />
        <div className="mt-3"><Choice value={transport} onChange={setTransport} options={(Object.keys(TRANSPORT_OPTIONS) as (keyof typeof TRANSPORT_OPTIONS)[]).map((k) => ({ v: k, label: TRANSPORT_OPTIONS[k].label, hint: TRANSPORT_OPTIONS[k].hint }))} /></div>
      </Card>}
      {!boss && st === 4 && !showAdv && <Card title={tw('Module für die Basis')} subtitle={tw('Für den Start nicht nötig – du kannst sie später im Stadtplan nachrüsten.')}><p className="text-sm text-slate-300">✅ {tw('Startpaket steht. Mit „Firma gründen“ geht es los.')}</p></Card>}
      {!boss && st === 4 && showAdv && <Card title={tr(`5 · Module für die Basis (optional)`)} subtitle={tr(`Einmalige Investition – spart später Zeit oder erhöht die Qualität.`)}>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(HQ_UPGRADES) as HqUpgradeId[]).map((m) => (
            <label key={m} className={`sel-label flex cursor-pointer gap-2.5 rounded-lg border p-2.5 text-sm transition ${mods.includes(m) ? 'border-emerald-500 bg-emerald-950/70 ring-1 ring-accent-500' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}>
              <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-500" checked={mods.includes(m)} onChange={() => toggleMod(m)} />
              <span><b>{HQ_UPGRADES[m].label}</b> · {eur(HQ_UPGRADES[m].cost)}<div className="text-xs text-slate-400">{HQ_UPGRADES[m].description}</div></span>
            </label>
          ))}
        </div>
      </Card>}
      <LegalLinks className="pt-2" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-3 py-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] backdrop-blur" data-testid="wiz-footer">
        <div className="mx-auto max-w-4xl space-y-1.5">
          <div className="flex items-end justify-between gap-2" data-testid="wiz-plan">
            <div className="min-w-0"><div className="truncate text-[0.6875rem] uppercase tracking-wide text-slate-400" data-testid="wiz-plan-label">{tr(plan.label)}</div>
              <div className={`text-xl font-bold leading-tight ${cashLeft < 0 ? 'text-rose-400' : cashLeft < 3000 ? 'text-amber-400' : 'text-emerald-400'}`} data-testid="wiz-plan-cash">{eur(cashLeft)}</div></div>
            <div className="shrink-0 text-right text-[0.6875rem] leading-tight text-slate-400">{boss ? <div>{tr(`· Material`)} {eur(BOSS_START.budget)}{tr(`/Monat`)}</div> : <><div>{tr(`Schulden`)} <b className="text-slate-200" data-testid="wiz-plan-debt">{eur(plan.debt)}</b></div><div>{tr(`Fixkosten/Monat`)} <b className="text-slate-200" data-testid="wiz-plan-fixed">{eur(plan.monthlyFixed)}</b></div></>}</div>
          </div>
          {cashLeft < 0 && <div className="text-xs text-rose-400">{tr(`zu teuer – wähle weniger aus`)}</div>}
          <div className="flex gap-2">
            {st > 0 && <Btn tone="ghost" size="lg" data-testid="wiz-back" className="shrink-0" onClick={() => setStep(st - 1)}><BackArrow /> {tw('Zurück')}</Btn>}
            {st < last ? <Btn size="lg" data-testid="wiz-next" className="min-w-0 flex-1" onClick={() => setStep(st + 1)}>{tw('Weiter')} →</Btn>
              : <Btn onClick={() => setConfirming(true)} disabled={!valid} size="lg" data-testid="wiz-submit" className="min-w-0 flex-1">{boss ? tr(`🧑‍💼 Stelle antreten`) : tr(`🚀 Firma gründen`)}</Btn>}
          </div>
        </div>
      </div>
      {confirming && <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tw('Gründung bestätigen')} data-testid="wiz-confirm" onClick={() => setConfirming(false)}>
        <div className="card max-h-[88vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-base font-semibold text-slate-100">{tw('Gründung bestätigen')}</h2>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm" data-testid="wiz-confirm-sum">
            <dt className="text-slate-400">{tw('Modus')}</dt><dd className="text-right font-medium">{tr(plan.label)}</dd>
            <dt className="text-slate-400">{tw('Firma')}</dt><dd className="truncate text-right font-medium">{effCompany}</dd>
            <dt className="text-slate-400">{tw('Gründer')}</dt><dd className="truncate text-right font-medium">{founderName}</dd>
            <dt className="text-slate-400">{tw('Startkapital')}</dt><dd className="text-right font-bold text-emerald-400">{eur(plan.cash)}</dd>
            <dt className="text-slate-400">{tw('Schulden')}</dt><dd className="text-right font-medium">{eur(plan.debt)}</dd>
            <dt className="text-slate-400">{tw('Fixkosten/Monat')}</dt><dd className="text-right font-medium">{eur(plan.monthlyFixed)}</dd>
          </dl>
          {(() => { const old = readSlots().auto?.data ?? null; return old?.setup ? <div className="mt-2 text-xs text-amber-300" data-testid="wiz-confirm-old">⚠ {tw('Der Autosave-Slot enthält noch deine alte Partie – sie wird mit der neuen überschrieben.')}<SlotSaveRow source={old} testid="wzs" /></div> : null; })()}
          <div className="mt-3 flex gap-2"><Btn data-testid="wiz-confirm-ok" className="flex-1" onClick={() => { setConfirming(false); submit(); }}>{boss ? tr(`🧑‍💼 Stelle antreten`) : tr(`🚀 Firma gründen`)}</Btn><Btn tone="ghost" data-testid="wiz-confirm-back" onClick={() => setConfirming(false)}>{tw('Zurück')}</Btn></div>
        </div>
      </div>}
    </div>
  );
}
