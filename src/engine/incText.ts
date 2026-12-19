/**
 * v1.40: Texte der Krankmeldungen, Unfälle und Zwischenfälle in DE/EN/RU.
 * Die Engine erzeugt deutsche Strings über `it(id, vars)` (Spielstände/Protokoll bleiben deutsch, wie bisher);
 * `localizeEngine(lang, text)` erkennt solche Strings über ihre Vorlage wieder und liefert sie in der Zielsprache.
 * Variablen (Namen, Daten, Beträge) bleiben unverändert, Wörter aus `W` (Unfallart, Gegenstände …) werden mit übersetzt.
 */
export type Lang3 = 'de' | 'en' | 'ru';
type T3 = [string, string, string];
const D: Record<string, T3> = {
  // ---- eAU / Krankmeldung ----
  'sick.ok': ['Verstanden – Vertretung suchen', 'Understood – find a substitute', 'Понятно – искать замену'],
  'sick.ok.h': ['Kalender: „Vertretung zuweisen“', 'Calendar: “Assign substitute”', 'Календарь: «Назначить замену»'],
  'sick.title': ['🩺 {name}: eAU liegt vor', '🩺 {name}: eAU received', '🩺 {name}: получен eAU'],
  'sick.title.long': ['🩺 {name}: Langzeit-eAU liegt vor', '🩺 {name}: long-term eAU received', '🩺 {name}: получен долгосрочный eAU'],
  'sick.text': ['{time} Uhr: Für {name} liegt eine eAU vor – arbeitsunfähig bis {until} ({n} Tage), ohne Angabe einer Diagnose. {who} brauchen eine Vertretung. Im Kalender siehst du die betroffenen Slots (⚠️ Vertretung nötig).', '{time}: an eAU is on file for {name} – unfit for work until {until} ({n} days), no diagnosis given. {who} need a substitute. The calendar shows the affected slots (⚠️ Substitute needed).', '{time}: на {name} поступил eAU – нетрудоспособен до {until} ({n} дн.), диагноз не указан. {who} нужна замена. В календаре видны затронутые слоты (⚠️ Нужна замена).'],
  'sick.text.long': ['{time} Uhr: Für {name} liegt eine Langzeit-eAU vor – arbeitsunfähig bis {until} ({n} Tage), ohne Diagnose. Die ersten 42 Tage zahlt die Firma Entgeltfortzahlung (80 % U1-Erstattung), danach Krankengeld der Kasse. {who} brauchen eine Vertretung.', '{time}: a long-term eAU is on file for {name} – unfit until {until} ({n} days), no diagnosis. The company pays continued wages for the first 42 days (80 % U1 refund), then sickness benefit from the insurer. {who} need a substitute.', '{time}: на {name} поступил долгосрочный eAU – нетрудоспособен до {until} ({n} дн.), без диагноза. Первые 42 дня фирма платит Entgeltfortzahlung (возврат U1 80 %), затем Krankengeld от кассы. {who} нужна замена.'],
  'sick.log': ['🩺 {time} · eAU liegt vor: {name} arbeitsunfähig bis {until} ({n} Tage, Diagnose unbekannt).', '🩺 {time} · eAU received: {name} unfit for work until {until} ({n} days, diagnosis unknown).', '🩺 {time} · eAU получен: {name} нетрудоспособен до {until} ({n} дн., диагноз неизвестен).'],
  'sick.log.need': ['🩺 {time} · eAU liegt vor: {name} arbeitsunfähig bis {until} ({n} Tage, Diagnose unbekannt). {m} Einsatz/Einsätze brauchen eine Vertretung.', '🩺 {time} · eAU received: {name} unfit for work until {until} ({n} days, diagnosis unknown). {m} job(s) need a substitute.', '🩺 {time} · eAU получен: {name} нетрудоспособен до {until} ({n} дн., диагноз неизвестен). Выездов, требующих замены: {m}.'],
  'kind.title': ['👶 {name}: Kind krank – Betreuung', '👶 {name}: child sick – childcare', '👶 {name}: ребёнок болен – уход'],
  'kind.text': ['{time} Uhr: {name} bleibt wegen Kinderbetreuung zu Hause (Kinderkrankengeld, 1 Tag, bis {until}). {who} brauchen eine Vertretung.', '{time}: {name} stays home for childcare (child sickness benefit, 1 day, until {until}). {who} need a substitute.', '{time}: {name} остаётся дома с ребёнком (Kinderkrankengeld, 1 день, до {until}). {who} нужна замена.'],
  'kind.log': ['👶 {time} · {name} bleibt wegen Kinderbetreuung zu Hause (1 Tag).', '👶 {time} · {name} stays home for childcare (1 day).', '👶 {time} · {name} остаётся дома с ребёнком (1 день).'],
  'kind.log.need': ['👶 {time} · {name} bleibt wegen Kinderbetreuung zu Hause (1 Tag). {m} Einsatz/Einsätze brauchen eine Vertretung.', '👶 {time} · {name} stays home for childcare (1 day). {m} job(s) need a substitute.', '👶 {time} · {name} остаётся дома с ребёнком (1 день). Выездов, требующих замены: {m}.'],
  'folge.title': ['⚠️ {name}: Folgebescheinigung eingegangen', '⚠️ {name}: follow-up certificate received', '⚠️ {name}: поступил продлевающий больничный (Folgebescheinigung)'],
  'folge.text': ['{time} Uhr: Für {name} ging eine Folgebescheinigung (eAU) ein – arbeitsunfähig jetzt bis {until} (+{n} Tage). {who} brauchen weiter eine Vertretung.', '{time}: a follow-up certificate (eAU) arrived for {name} – unfit for work now until {until} (+{n} days). {who} still need a substitute.', '{time}: на {name} поступила Folgebescheinigung (eAU) – нетрудоспособен теперь до {until} (+{n} дн.). {who} по-прежнему нужна замена.'],
  'folge.log': ['📄 Folgebescheinigung für {name}: arbeitsunfähig bis {until} (+{n} Tage).', '📄 Follow-up certificate for {name}: unfit for work until {until} (+{n} days).', '📄 Folgebescheinigung для {name}: нетрудоспособен до {until} (+{n} дн.).'],
  'krg.log': ['🏥 {name}: ab heute Krankengeld der Kasse – keine Lohnfortzahlung mehr (nach 42 Tagen). Der Slot braucht weiter eine Vertretung.', '🏥 {name}: from today sickness benefit from the insurer – no more continued wages (after 42 days). The slot still needs a substitute.', '🏥 {name}: с сегодня Krankengeld от кассы – Lohnfortzahlung больше нет (после 42 дней). Слоту по-прежнему нужна замена.'],
  // ---- Unfälle ----
  'acc.log': ['🩹 {time} · Unfall: {name} – {kind} (Ausfall {n} Tage).', '🩹 {time} · Accident: {name} – {kind} (out {n} days).', '🩹 {time} · Несчастный случай: {name} – {kind} (отсутствие {n} дн.).'],
  'acc.title': ['🩹 {name}: Arbeitsunfall – {kind}', '🩹 {name}: work accident – {kind}', '🩹 {name}: несчастный случай на работе – {kind}'],
  'acc.title.weg': ['🚑 {name}: Wegeunfall', '🚑 {name}: commuting accident', '🚑 {name}: несчастный случай по дороге (Wegeunfall)'],
  'acc.text.short': ['{time} Uhr: {name} {what} (Objekt {client}). Ausfall {n} Tag(e) bis {until}. Bei höchstens 3 Tagen genügt der Eintrag im Verbandbuch – keine Unfallanzeige nötig.', '{time}: {name} {what} (site {client}). Out for {n} day(s) until {until}. Up to 3 days only needs a first-aid book entry – no accident report required.', '{time}: {name} {what} (объект {client}). Отсутствие {n} дн. до {until}. До 3 дней достаточно записи в Verbandbuch – Unfallanzeige не нужна.'],
  'acc.text.long': ['{time} Uhr: {name} {what} (Objekt {client}). Ausfall {n} Tage bis {until}. Ab 4 Tagen Arbeitsunfähigkeit ist die Unfallanzeige an die BG BAU Pflicht – innerhalb von 3 Tagen, sonst droht ein Bußgeld. Die BG prüft dabei PSA und Ausstattung.', '{time}: {name} {what} (site {client}). Out for {n} days until {until}. From 4 days of incapacity the accident report to BG BAU is mandatory – within 3 days, or a fine follows. The BG checks PPE and equipment.', '{time}: {name} {what} (объект {client}). Отсутствие {n} дн. до {until}. С 4 дней нетрудоспособности Unfallanzeige в BG BAU обязательна – в течение 3 дней, иначе штраф. BG проверяет PSA и оснащение.'],
  'acc.o.vb': ['Im Verbandbuch eintragen', 'Enter in the first-aid book', 'Записать в Verbandbuch'],
  'acc.o.vb.h': ['kostenlos, erfüllt die Meldepflicht', 'free, meets the reporting duty', 'бесплатно, выполняет обязанность уведомления'],
  'acc.o.anzeige': ['Unfallanzeige an BG BAU senden', 'Send accident report to BG BAU', 'Отправить Unfallanzeige в BG BAU'],
  'acc.o.anzeige.h': ['Frist 3 Tage · BG prüft PSA & Ausstattung', 'deadline 3 days · BG checks PPE & equipment', 'срок 3 дня · BG проверяет PSA и оснащение'],
  'acc.r.vb': ['Eintrag im Verbandbuch', 'first-aid book entry made', 'запись в Verbandbuch сделана'],
  'acc.r.vb.no': ['Verbandbuch nicht geführt', 'first-aid book not kept', 'Verbandbuch не заполнен'],
  'acc.r.bg': ['Unfallanzeige gesendet – BG BAU übernimmt die Heilbehandlung', 'accident report sent – BG BAU covers the treatment', 'Unfallanzeige отправлена – BG BAU берёт на себя лечение'],
  'acc.r.late': ['Unfallanzeige zu spät – Bußgeld', 'accident report too late – fine', 'Unfallanzeige опоздала – штраф'],
  'acc.r.mangel': ['BG BAU Prüfung: Mangel ({m}) – Bußgeld', 'BG BAU inspection: defect ({m}) – fine', 'проверка BG BAU: недостаток ({m}) – штраф'],
  'acc.r.team': ['Teammoral −3', 'team morale −3', 'мораль команды −3'],
  // ---- Zwischenfälle (Allgemein) ----
  'inc.log': ['⏱ {time} · {title}', '⏱ {time} · {title}', '⏱ {time} · {title}'],
  'fx.exh': ['Erschöpfung {d}', 'Exhaustion {d}', 'Усталость {d}'],
  'fx.ack': ['zur Kenntnis genommen', 'noted', 'принято к сведению'],
  'fx.miss': ['Chance verpasst', 'chance missed', 'возможность упущена'],
  'fx.cancelled': ['Einsatz heute abgesagt', 'job cancelled today', 'выезд сегодня отменён'],
  'fx.repaired': ['repariert', 'repaired', 'отремонтировано'],
  'fx.fine': ['ist gutgegangen', 'went well', 'обошлось'],
  'fx.loyal': ['Treue +2', 'loyalty +2', 'лояльность +2'],
  'fx.nd': ['Auftrag angelegt – bitte einplanen', 'job created – please schedule it', 'заказ создан – запланируй его'],
  'fx.ins': ['Betriebshaftpflicht reguliert den Rest', 'liability insurance covers the rest', 'Betriebshaftpflicht покрывает остальное'],
  'fx.claim': ['Beschwerde droht', 'complaint likely', 'возможна жалоба'],
  'fx.talk': ['Treue +2', 'loyalty +2', 'лояльность +2'],
  'fx.warn': ['Abmahnung in der Akte', 'warning letter on file', 'Abmahnung в личном деле'],
  'fx.climate': ['Betriebsklima +2', 'team climate +2', 'климат в коллективе +2'],
  'fx.delay': ['Tour verzögert', 'tour delayed', 'тур задержан'],
  'fx.clean': ['keine Beanstandung', 'no findings', 'замечаний нет'],
  'fx.fks': ['FKS: Verstoß festgestellt', 'FKS: violation found', 'FKS: выявлено нарушение'],
  // ---- Schlüssel ----
  'key.title': ['🔑 Schlüssel vergessen – {client}', '🔑 Key forgotten – {client}', '🔑 Забыт ключ – {client}'],
  'key.text': ['{time} Uhr: {name} steht vor {client} – der Schlüssel liegt noch im Büro. Der Kunde wartet.', '{time}: {name} is standing in front of {client} – the key is still at the office. The client is waiting.', '{time}: {name} стоит перед {client} – ключ остался в офисе. Клиент ждёт.'],
  'key.o.BOSS': ['Ich bringe den Ersatzschlüssel', 'I bring the spare key', 'Я привезу запасной ключ'],
  'key.o.SEND': ['Kollegen schicken', 'Send a colleague', 'Отправить коллегу'],
  'key.o.CANCEL': ['Einsatz heute absagen', 'Cancel today’s job', 'Отменить выезд сегодня'],
  'key.h.BOSS': ['Gründer +14 Erschöpfung, Kunde bleibt zufrieden', 'Founder +14 exhaustion, client stays happy', 'Основатель +14 усталости, клиент доволен'],
  'key.h.SEND': ['−15 € Fahrt, jemand anderes +8 Erschöpfung', '−15 € trip, someone else +8 exhaustion', '−15 € поездка, у другого +8 усталости'],
  'key.h.CANCEL': ['−60 € Entschädigung, Kunde −10, Ruf −0,5', '−60 € compensation, client −10, reputation −0.5', '−60 € компенсация, клиент −10, репутация −0,5'],
  // ---- Panne ----
  'bdm.title': ['🛠 Gerätedefekt – {client}', '🛠 Machine failure – {client}', '🛠 Поломка техники – {client}'],
  'bdv.title': ['🛠 Fahrzeugpanne – {client}', '🛠 Vehicle breakdown – {client}', '🛠 Поломка автомобиля – {client}'],
  'bdm.text': ['{time} Uhr: Das Gerät fällt aus (Zustand schlecht) – {name} steckt bei {client} fest.', '{time}: The machine fails (poor condition) – {name} is stuck at {client}.', '{time}: техника выходит из строя (плохое состояние) – {name} застрял у {client}.'],
  'bdv.text': ['{time} Uhr: Das Fahrzeug fällt aus (Zustand schlecht) – {name} steckt bei {client} fest.', '{time}: The vehicle fails (poor condition) – {name} is stuck at {client}.', '{time}: автомобиль выходит из строя (плохое состояние) – {name} застрял у {client}.'],
  'bdm.o.EXPRESS': ['Express-Service', 'Express service', 'Срочный сервис'], 'bdv.o.EXPRESS': ['Express-Service', 'Express service', 'Срочный сервис'],
  'bdm.o.SPARE': ['Ersatzgerät leihen', 'Borrow a spare machine', 'Взять технику напрокат'], 'bdv.o.SPARE': ['Leihwagen nehmen', 'Take a rental car', 'Взять прокатный автомобиль'],
  'bdm.o.MANUAL': ['Per Hand weiterarbeiten', 'Continue by hand', 'Работать вручную'], 'bdv.o.MANUAL': ['Mit Bahn/Bus weiter', 'Continue by train/bus', 'Ехать на поезде/автобусе'],
  'bd.h.EXPRESS': ['−180 €, Zustand wieder gut, Schicht gerettet', '−180 €, condition good again, shift saved', '−180 €, состояние снова хорошее, смена спасена'],
  'bd.h.SPARE': ['−60 €, etwas Zeit verloren (+6 Erschöpfung)', '−60 €, some time lost (+6 exhaustion)', '−60 €, немного времени потеряно (+6 усталости)'],
  'bd.h.MANUAL': ['+14 Erschöpfung, Kunde −4', '+14 exhaustion, client −4', '+14 усталости, клиент −4'],
  // ---- Stau ----
  'trf.title': ['🚦 Stau / Verspätung – {client}', '🚦 Traffic jam / delay – {client}', '🚦 Пробка / опоздание – {client}'],
  'trfw.title': ['🚦 Stau / Verspätung – {client}', '🚦 Traffic jam / delay – {client}', '🚦 Пробка / опоздание – {client}'],
  'trf.text': ['{time} Uhr: {name} steckt im Stau – ca. 30–60 Minuten Verspätung bei {client}.', '{time}: {name} is stuck in traffic – about 30–60 minutes late at {client}.', '{time}: {name} стоит в пробке – опоздание у {client} около 30–60 минут.'],
  'trfw.text': ['{time} Uhr: {name} steckt im Stau (schlechtes Wetter) – ca. 30–60 Minuten Verspätung bei {client}.', '{time}: {name} is stuck in traffic (bad weather) – about 30–60 minutes late at {client}.', '{time}: {name} стоит в пробке (плохая погода) – опоздание у {client} около 30–60 минут.'],
  'trf.o.WARN': ['Kunden vorwarnen', 'Warn the client', 'Предупредить клиента'], 'trfw.o.WARN': ['Kunden vorwarnen', 'Warn the client', 'Предупредить клиента'],
  'trf.o.SHIFT': ['Arbeit umverteilen', 'Redistribute work', 'Перераспределить работу'], 'trfw.o.SHIFT': ['Arbeit umverteilen', 'Redistribute work', 'Перераспределить работу'],
  'trf.o.RISK': ['Einfach durchziehen', 'Just push through', 'Просто продолжать'], 'trfw.o.RISK': ['Einfach durchziehen', 'Just push through', 'Просто продолжать'],
  'trf.h.WARN': ['kostenlos, Kunde zeigt Verständnis', 'free, client understands', 'бесплатно, клиент с пониманием'],
  'trf.h.SHIFT': ['−10 €, +5 Erschöpfung', '−10 €, +5 exhaustion', '−10 €, +5 усталости'],
  'trf.h.RISK': ['Risiko für Beschwerde (Kunde −10, Ruf −0,4)', 'risk of a complaint (client −10, reputation −0.4)', 'риск жалобы (клиент −10, репутация −0,4)'],
  // ---- Material ----
  'sup.title': ['🧴 Schwieriges Objekt – {client}', '🧴 Difficult site – {client}', '🧴 Сложный объект – {client}'],
  'sup.text': ['{time} Uhr: Bei {client} ist die Verschmutzung ungewöhnlich stark, das Konzentrat reicht nicht. {name} fragt nach Lösungen.', '{time}: At {client} the soiling is unusually heavy and the concentrate is not enough. {name} asks for solutions.', '{time}: у {client} загрязнение необычно сильное, концентрата не хватает. {name} просит решения.'],
  'sup.o.EXPRESS': ['Express-Lieferung bestellen', 'Order express delivery', 'Заказать срочную доставку'],
  'sup.o.ALLOWANCE': ['Erschwerniszulage zahlen', 'Pay a hardship allowance', 'Выплатить надбавку за сложность'],
  'sup.o.DISCOUNT': ['Kunden Preisnachlass geben', 'Give the client a discount', 'Дать клиенту скидку'],
  'sup.h.EXPRESS': ['−45 €, Qualität gesichert', '−45 €, quality secured', '−45 €, качество обеспечено'],
  'sup.h.ALLOWANCE': ['−35 €, Moral +6, Treue +2', '−35 €, morale +6, loyalty +2', '−35 €, мораль +6, лояльность +2'],
  'sup.h.DISCOUNT': ['−{amt} €, Kunde +3', '−{amt} €, client +3', '−{amt} €, клиент +3'],
  // ---- Notdienst ----
  'nd.title': ['🚨 Spontaner Notdienst – {client}', '🚨 Spontaneous emergency job – {client}', '🚨 Внезапный срочный вызов – {client}'],
  'nd.text': ['{time} Uhr: {client} braucht heute noch Hilfe ({slot}) – ca. {rate} €/h netto, Eilzuschlag inklusive.', '{time}: {client} needs help today ({slot}) – about {rate} €/h net, rush surcharge included.', '{time}: {client} срочно нужна помощь сегодня ({slot}) – около {rate} €/ч нетто, срочная надбавка включена.'],
  'nd.o.PLAN': ['Annehmen & im Kalender planen', 'Accept & schedule in the calendar', 'Принять и запланировать в календаре'],
  'nd.o.DECLINE': ['Ablehnen', 'Decline', 'Отклонить'],
  'nd.h.PLAN': ['Auftrag wird angelegt, Planer öffnet sich', 'job is created, planner opens', 'заказ создаётся, открывается планировщик'],
  'nd.h.DECLINE': ['keine Folgen', 'no consequences', 'без последствий'],
  // ---- Alarm ----
  'alm.title': ['🚨 Alarmanlage ausgelöst – {client}', '🚨 Alarm triggered – {client}', '🚨 Сработала сигнализация – {client}'],
  'alm.text': ['{time} Uhr: Beim Betreten von {client} geht die Alarmanlage los – {name} hat keinen Code. Der Wachdienst ist alarmiert.', '{time}: When entering {client} the alarm goes off – {name} has no code. The security service has been alerted.', '{time}: при входе в {client} срабатывает сигнализация – у {name} нет кода. Охрана уже оповещена.'],
  'alm.o.WAIT': ['Auf den Wachdienst warten', 'Wait for the security service', 'Ждать охрану'],
  'alm.o.CODE': ['Kunden anrufen & Code holen', 'Call the client & get the code', 'Позвонить клиенту и узнать код'],
  'alm.o.CALL': ['Wachdienst-Einsatz bezahlen', 'Pay the security call-out', 'Оплатить выезд охраны'],
  'alm.h.WAIT': ['kostenlos, Zeit verloren (+4 Erschöpfung), Kunde −3', 'free, time lost (+4 exhaustion), client −3', 'бесплатно, потеря времени (+4 усталости), клиент −3'],
  'alm.h.CODE': ['Gründer +5 Erschöpfung, Kunde bleibt ruhig', 'founder +5 exhaustion, client stays calm', 'основатель +5 усталости, клиент спокоен'],
  'alm.h.CALL': ['−45 €, Einsatz läuft weiter', '−45 €, job continues', '−45 €, работа продолжается'],
  // ---- Gesperrt ----
  'lck.title': ['🚪 Objekt gesperrt – {client}', '🚪 Site closed – {client}', '🚪 Объект закрыт – {client}'],
  'lck.text': ['{time} Uhr: {name} steht vor verschlossener Tür bei {client} – das Objekt ist heute gesperrt (Umbau/Sperrung). Die Fahrt war umsonst.', '{time}: {name} is facing a locked door at {client} – the site is closed today (renovation/closure). The trip was in vain.', '{time}: {name} стоит перед закрытой дверью у {client} – объект сегодня закрыт (ремонт/ограничение). Поездка напрасна.'],
  'lck.o.FEE': ['Anfahrtspauschale berechnen', 'Charge the call-out fee', 'Выставить плату за выезд'],
  'lck.o.FREE': ['Kostenlos neu terminieren', 'Reschedule for free', 'Бесплатно перенести'],
  'lck.h.FEE': ['+{fee} €, Kunde −6', '+{fee} €, client −6', '+{fee} €, клиент −6'],
  'lck.h.FREE': ['−15 € Fahrtkosten, Kunde +2', '−15 € travel costs, client +2', '−15 € расходы на дорогу, клиент +2'],
  // ---- Terminverschiebung ----
  'rsc.title': ['📆 Terminverschiebung – {client}', '📆 Short-notice reschedule – {client}', '📆 Перенос срока – {client}'],
  'rsc.text': ['{time} Uhr: {client} bittet kurzfristig, die heutige Reinigung auf einen anderen Slot zu verschieben.', '{time}: {client} asks at short notice to move today’s cleaning to another slot.', '{time}: {client} в последний момент просит перенести сегодняшнюю уборку на другой слот.'],
  'rsc.o.ACCEPT': ['Verschieben (heute entfällt)', 'Move it (today is dropped)', 'Перенести (сегодня отменяется)'],
  'rsc.o.FEE': ['Verschieben gegen Umplanungsgebühr', 'Move it for a rescheduling fee', 'Перенести за плату'],
  'rsc.o.DECLINE': ['Ablehnen', 'Decline', 'Отклонить'],
  'rsc.h.ACCEPT': ['Einsatz heute entfällt, Kunde +4', 'job today is dropped, client +4', 'выезд сегодня отменяется, клиент +4'],
  'rsc.h.FEE': ['+25 €, Einsatz entfällt, Kunde −1', '+25 €, job dropped, client −1', '+25 €, выезд отменяется, клиент −1'],
  'rsc.h.DECLINE': ['Kunde −5, Ruf −0,2', 'client −5, reputation −0.2', 'клиент −5, репутация −0,2'],
  // ---- Reklamation ----
  'scm.title': ['😠 Reklamation vor Ort – {client}', '😠 On-site complaint – {client}', '😠 Жалоба на месте – {client}'],
  'scm.text': ['{time} Uhr: Bei {client} beanstandet der Kunde sofort einen Raum – {name} soll nachbessern.', '{time}: At {client} the client immediately complains about a room – {name} is asked to redo it.', '{time}: у {client} клиент сразу предъявляет претензию к помещению – {name} должен переделать.'],
  'scm.o.REDO': ['Sofort nachbessern', 'Redo it right away', 'Сразу переделать'],
  'scm.o.DISCOUNT': ['Preisnachlass anbieten', 'Offer a discount', 'Предложить скидку'],
  'scm.o.REJECT': ['Reklamation zurückweisen', 'Reject the complaint', 'Отклонить жалобу'],
  'scm.h.REDO': ['−{redo} € Mehrarbeit, +8 Erschöpfung, Kunde +4', '−{redo} € extra work, +8 exhaustion, client +4', '−{redo} € доп. работа, +8 усталости, клиент +4'],
  'scm.h.DISCOUNT': ['−{disc} €, Kunde +2', '−{disc} €, client +2', '−{disc} €, клиент +2'],
  'scm.h.REJECT': ['Kunde −8, Ruf −0,5', 'client −8, reputation −0.5', 'клиент −8, репутация −0,5'],
  // ---- Sachschaden ----
  'dmg.title': ['💥 Sachschaden – {client}', '💥 Property damage – {client}', '💥 Материальный ущерб – {client}'],
  'dmg.text': ['{time} Uhr: {name} hat bei {client} {what} beschädigt. Der Kunde fordert Ersatz (ca. {amt} €).', '{time}: {name} damaged {what} at {client}. The client demands compensation (about {amt} €).', '{time}: {name} повредил(а) {what} у {client}. Клиент требует возмещения (около {amt} €).'],
  'dmg.o.INSURANCE': ['Betriebshaftpflicht melden', 'Report to liability insurance', 'Сообщить в Betriebshaftpflicht'],
  'dmg.o.PAY': ['Schaden direkt bezahlen', 'Pay the damage directly', 'Оплатить ущерб сразу'],
  'dmg.o.DENY': ['Haftung bestreiten', 'Dispute liability', 'Оспорить ответственность'],
  'dmg.h.INSURANCE': ['−{fr} € Selbstbeteiligung, Kunde bleibt ruhig', '−{fr} € deductible, client stays calm', '−{fr} € франшиза, клиент спокоен'],
  'dmg.h.PAY': ['−{amt} €, Kunde +3', '−{amt} €, client +3', '−{amt} €, клиент +3'],
  'dmg.h.DENY': ['Kunde −12, Ruf −1, Beschwerde droht', 'client −12, reputation −1, complaint likely', 'клиент −12, репутация −1, возможна жалоба'],
  // ---- Ausfall Wasser/Strom ----
  'out.title': ['🔌 Ausfall beim Kunden – {client}', '🔌 Outage at the client – {client}', '🔌 Отключение у клиента – {client}'],
  'out.text': ['{time} Uhr: Bei {client} fällt {what} aus – ohne ist die Reinigung kaum möglich.', '{time}: At {client} {what} is out – cleaning is hardly possible without it.', '{time}: у {client} нет {what} – без этого уборка почти невозможна.'],
  'out.o.WAIT': ['Warten, bis es wieder läuft', 'Wait until it works again', 'Ждать восстановления'],
  'out.o.PARTIAL': ['Trockenarbeiten erledigen', 'Do the dry work only', 'Сделать только сухую уборку'],
  'out.o.RESCHED': ['Termin kostenfrei verschieben', 'Reschedule for free', 'Бесплатно перенести'],
  'out.h.WAIT': ['+4 Erschöpfung, Kunde −2', '+4 exhaustion, client −2', '+4 усталости, клиент −2'],
  'out.h.PARTIAL': ['−{loss} € weniger Umsatz, Kunde −2', '−{loss} € less revenue, client −2', '−{loss} € меньше выручки, клиент −2'],
  'out.h.RESCHED': ['Einsatz entfällt, Kunde +1', 'job dropped, client +1', 'выезд отменяется, клиент +1'],
  // ---- Parken ----
  'prk.title': ['🅿️ Parkproblem – {client}', '🅿️ Parking problem – {client}', '🅿️ Проблема с парковкой – {client}'],
  'prk.text': ['{time} Uhr: In der Nähe von {client} gibt es keinen Parkplatz. {name} überlegt, kurz im Halteverbot zu stehen.', '{time}: There is no parking near {client}. {name} considers stopping briefly in a no-stopping zone.', '{time}: рядом с {client} нет парковки. {name} думает ненадолго встать в зоне запрета остановки.'],
  'prk.o.RISK': ['Kurz im Halteverbot stehen', 'Stop briefly in the no-stopping zone', 'Ненадолго встать в зоне запрета'],
  'prk.o.FAR': ['Weiter weg parken', 'Park further away', 'Припарковаться подальше'],
  'prk.o.GARAGE': ['Parkhaus nutzen', 'Use a car park', 'Воспользоваться паркингом'],
  'prk.h.RISK': ['50 % Knöllchen (−35 €)', '50 % chance of a ticket (−35 €)', '50 % шанс штрафа (−35 €)'],
  'prk.h.FAR': ['+4 Erschöpfung, Zeit verloren', '+4 exhaustion, time lost', '+4 усталости, потеря времени'],
  'prk.h.GARAGE': ['−12 €', '−12 €', '−12 €'],
  // ---- Unentschuldigt ----
  'nsh.title': ['📵 Unentschuldigt gefehlt – {name}', '📵 No-show without notice – {name}', '📵 Прогул без предупреждения – {name}'],
  'nsh.text': ['{time} Uhr: {name} ist bei {client} nicht erschienen und geht nicht ans Telefon.', '{time}: {name} did not show up at {client} and does not answer the phone.', '{time}: {name} не пришёл(ла) к {client} и не берёт трубку.'],
  'nsh.o.COVER': ['Selbst einspringen', 'Step in myself', 'Выйти самому'],
  'nsh.o.TALK': ['Klärendes Gespräch führen', 'Have a clarifying talk', 'Провести разъясняющий разговор'],
  'nsh.o.WARN': ['Abmahnung erteilen', 'Issue a warning letter', 'Выдать Abmahnung'],
  'nsh.h.COVER': ['Einsatz läuft, Gründer +16 Erschöpfung', 'job goes ahead, founder +16 exhaustion', 'выезд состоится, основатель +16 усталости'],
  'nsh.h.TALK': ['Einsatz entfällt, Moral +2, Treue +2', 'job dropped, morale +2, loyalty +2', 'выезд отменяется, мораль +2, лояльность +2'],
  'nsh.h.WARN': ['Einsatz entfällt, Abmahnung in der Akte, Moral −6', 'job dropped, warning on file, morale −6', 'выезд отменяется, Abmahnung в деле, мораль −6'],
  // ---- Sprache ----
  'lng.title': ['💬 Missverständnis – {client}', '💬 Misunderstanding – {client}', '💬 Недопонимание – {client}'],
  'lng.text': ['{time} Uhr: {name} versteht den Kunden bei {client} nicht richtig (Deutsch nur Basis) – der Auftrag droht schiefzugehen.', '{time}: {name} does not understand the client at {client} properly (basic German only) – the job may go wrong.', '{time}: {name} плохо понимает клиента у {client} (немецкий базовый) – заказ может сорваться.'],
  'lng.o.CLARIFY': ['Telefonisch klären', 'Clarify by phone', 'Прояснить по телефону'],
  'lng.o.REDO': ['Nacharbeit nach Rücksprache', 'Rework after talking it through', 'Переделать после уточнения'],
  'lng.o.IGNORE': ['Weitermachen wie geplant', 'Carry on as planned', 'Продолжать по плану'],
  'lng.h.CLARIFY': ['Gründer +4 Erschöpfung, Kunde +2', 'founder +4 exhaustion, client +2', 'основатель +4 усталости, клиент +2'],
  'lng.h.REDO': ['−{redo} €, +6 Erschöpfung', '−{redo} €, +6 exhaustion', '−{redo} €, +6 усталости'],
  'lng.h.IGNORE': ['Kunde −8, Beschwerderisiko', 'client −8, complaint risk', 'клиент −8, риск жалобы'],
  // ---- Teamkonflikt ----
  'tfg.title': ['⚡ Streit im Team – {client}', '⚡ Team quarrel – {client}', '⚡ Ссора в команде – {client}'],
  'tfg.text': ['{time} Uhr: Bei {client} geraten {a} und {b} aneinander – die Stimmung kippt.', '{time}: At {client} {a} and {b} clash – the mood turns sour.', '{time}: у {client} {a} и {b} ссорятся – настроение портится.'],
  'tfg.o.MEDIATE': ['Vor Ort vermitteln', 'Mediate on site', 'Уладить на месте'],
  'tfg.o.SEPARATE': ['Getrennte Räume zuweisen', 'Assign separate rooms', 'Развести по разным помещениям'],
  'tfg.o.IGNORE': ['Laufen lassen', 'Let it run', 'Не вмешиваться'],
  'tfg.h.MEDIATE': ['Gründer +6 Erschöpfung, Betriebsklima +2', 'founder +6 exhaustion, team climate +2', 'основатель +6 усталости, климат +2'],
  'tfg.h.SEPARATE': ['−20 € Zeitverlust, Klima unverändert', '−20 € lost time, climate unchanged', '−20 € потеря времени, климат без изменений'],
  'tfg.h.IGNORE': ['Klima −4, Moral −5 beider', 'climate −4, morale −5 for both', 'климат −4, мораль −5 у обоих'],
  // ---- Zusatzwunsch ----
  'ext.title': ['➕ Zusatzwunsch – {client}', '➕ Extra request – {client}', '➕ Дополнительная просьба – {client}'],
  'ext.text': ['{time} Uhr: {client} möchte vor Ort noch eine zusätzliche Arbeit ({what}) erledigt haben.', '{time}: {client} would like an additional task done on site ({what}).', '{time}: {client} хочет, чтобы на месте сделали ещё одну работу ({what}).'],
  'ext.o.PAID': ['Gegen Aufpreis erledigen', 'Do it for a surcharge', 'Сделать за доплату'],
  'ext.o.FREE': ['Als Gefallen erledigen', 'Do it as a favour', 'Сделать как одолжение'],
  'ext.o.NO': ['Höflich ablehnen', 'Politely decline', 'Вежливо отказать'],
  'ext.h.PAID': ['+{pay} €, +6 Erschöpfung, 30 % Verzögerung → Kunde −3', '+{pay} €, +6 exhaustion, 30 % chance of delay → client −3', '+{pay} €, +6 усталости, 30 % риск задержки → клиент −3'],
  'ext.h.FREE': ['Kunde +6, +5 Erschöpfung', 'client +6, +5 exhaustion', 'клиент +6, +5 усталости'],
  'ext.h.NO': ['Kunde −2', 'client −2', 'клиент −2'],
  // ---- FKS ----
  'fks.title': ['🛂 Zoll / FKS-Kontrolle – {client}', '🛂 Customs / FKS inspection – {client}', '🛂 Проверка таможни / FKS – {client}'],
  'fks.text': ['{time} Uhr: Beamte der Finanzkontrolle Schwarzarbeit (FKS) prüfen bei {client} die Personalpapiere der Beschäftigten.', '{time}: Officers of the financial control unit against illegal work (FKS) check the staff papers at {client}.', '{time}: сотрудники FKS (контроль нелегальной занятости) проверяют у {client} документы работников.'],
  'fks.o.DOCS': ['Unterlagen vorlegen', 'Present the documents', 'Предъявить документы'],
  'fks.o.CALL': ['Steuerberater hinzuziehen', 'Call the tax advisor', 'Вызвать налогового консультанта'],
  'fks.h.DOCS': ['Ergebnis hängt vom echten Zustand ab (Minijob-Grenze, Verträge)', 'outcome depends on the real state (mini-job limit, contracts)', 'результат зависит от реального состояния (лимит миниджоба, договоры)'],
  'fks.h.CALL': ['−60 €, geringeres Bußgeld bei Verstößen', '−60 €, lower fine if there are violations', '−60 €, меньший штраф при нарушениях'],
};
/** Wörter in Variablen (Unfallarten, Gegenstände, Mängel, Slots …). */
const W: Record<string, [string, string]> = {
  'Rutschunfall': ['slip accident', 'падение на скользком полу'], 'Leitersturz': ['fall from a ladder', 'падение с лестницы'], 'Chemie-Verätzung': ['chemical burn', 'химический ожог'], 'Rücken-/Hebeverletzung': ['back/lifting injury', 'травма спины при подъёме'], 'Wegeunfall': ['commuting accident', 'несчастный случай по дороге'],
  'rutscht auf nassem Boden aus': ['slips on a wet floor', 'поскользнулся(ась) на мокром полу'], 'stürzt von der Leiter': ['falls off the ladder', 'упал(а) с лестницы'], 'bekommt aggressive Chemie auf die Haut': ['gets aggressive chemicals on the skin', 'получил(а) агрессивную химию на кожу'], 'verhebt sich am schweren Gerät': ['strains their back on the heavy machine', 'надорвал(а) спину на тяжёлой технике'], 'verunglückt auf dem Weg zum Objekt': ['has an accident on the way to the site', 'попал(а) в аварию по дороге на объект'],
  'eine Vase': ['a vase', 'вазу'], 'einen Bildschirm': ['a monitor', 'монитор'], 'eine Tischplatte': ['a table top', 'столешницу'], 'eine Glastür': ['a glass door', 'стеклянную дверь'], 'einen Teppich': ['a carpet', 'ковёр'],
  'das Wasser': ['the water supply', 'вода'], 'der Strom': ['the power', 'электричество'],
  'Fenster putzen': ['cleaning windows', 'мытьё окон'], 'Küche entfetten': ['degreasing the kitchen', 'обезжиривание кухни'], 'Lager aufräumen': ['tidying the storage room', 'уборка склада'], 'Teppich absaugen': ['vacuuming the carpet', 'пылесос ковра'],
  'Kollege': ['a colleague', 'коллега'], 'Früh': ['early', 'утро'], 'Tag': ['day', 'день'], 'Abend': ['evening', 'вечер'],
  'keine PSA im Lager': ['no PPE in stock', 'нет PSA на складе'], 'Leiter fehlt oder verschlissen': ['ladder missing or worn', 'лестницы нет или она изношена'], 'Gerät in schlechtem Zustand': ['machine in poor condition', 'техника в плохом состоянии'], 'Überlastung und Hektik': ['overload and rush', 'перегрузка и спешка'], 'Fahrzeug in schlechtem Zustand': ['vehicle in poor condition', 'автомобиль в плохом состоянии'],
};
const LI = { de: 0, en: 1, ru: 2 } as const;
const fill = (tpl: string, vars?: Record<string, string | number>) => { let o = tpl; if (vars) for (const [k, v] of Object.entries(vars)) o = o.split(`{${k}}`).join(String(v)); return o; };
/** Deutscher Text aus Vorlage + Variablen (so landet er im Spielstand/Protokoll). */
export const it = (id: string, vars?: Record<string, string | number>): string => { const t = D[id]; if (!t) throw new Error(`incText: unbekannte ID ${id}`); return fill(t[0], vars); };
export const INC_IDS = Object.keys(D);
export const incTemplate = (id: string): T3 | undefined => D[id];

interface Rx { re: RegExp; names: string[]; t: T3 }
let RX: Rx[] | null = null;
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function build(): Rx[] {
  if (RX) return RX;
  RX = Object.values(D).map((t) => { const names: string[] = []; const src = t[0].split(/(\{\w+\})/).map((p) => { const m = /^\{(\w+)\}$/.exec(p); if (m) { names.push(m[1]); return '(.+?)'; } return esc(p); }).join(''); return { re: new RegExp(`^${src}$`), names, t, len: t[0].replace(/\{\w+\}/g, '').length } as Rx & { len: number }; })
    .sort((a, b) => (b as unknown as { len: number }).len - (a as unknown as { len: number }).len);
  return RX;
}
const word = (lang: Lang3, v: string): string => { const w = W[v]; return w && lang !== 'de' ? w[lang === 'en' ? 0 : 1] : v; };
function matchOne(lang: Lang3, text: string): string | null {
  for (const r of build()) { const m = r.re.exec(text); if (!m) continue; const vars: Record<string, string> = {}; r.names.forEach((n, i) => { vars[n] = word(lang, m[i + 1]); }); return fill(r.t[LI[lang]], vars); }
  return null;
}
const FX_WORDS: Record<string, [string, string]> = { 'Ruf': ['Reputation', 'Репутация'], 'Moral': ['Morale', 'Мораль'], 'Kundenzufriedenheit': ['Client satisfaction', 'Удовлетворённость клиента'], 'Treue': ['Loyalty', 'Лояльность'], 'keine Folgen': ['no consequences', 'без последствий'] };
function fxPart(lang: Lang3, p: string): string {
  const m = matchOne(lang, p); if (m) return m;
  const f = /^(Ruf|Moral|Kundenzufriedenheit|Treue) ([+−][\d.,]+)$/.exec(p); if (f) return `${FX_WORDS[f[1]][lang === 'en' ? 0 : 1]} ${f[2]}`;
  return FX_WORDS[p] ? FX_WORDS[p][lang === 'en' ? 0 : 1] : p;
}
/** Übersetzt Engine-Texte dieses Moduls (Titel, Texte, Optionen, Protokollzeilen, Folgen); unbekannte Texte bleiben unverändert. */
export function localizeEngine(lang: Lang3, text: string): string {
  if (lang === 'de' || !text) return text;
  // Protokollzeile einer Entscheidung: „Titel: Wahl → Folgen.“
  const m = /^(.*) → (.*)\.$/.exec(text);
  if (m) {
    const head = m[1]; const eff = m[2].split(', ').map((p) => fxPart(lang, p)).join(', ');
    for (let i = head.indexOf(': '); i >= 0; i = head.indexOf(': ', i + 1)) { const t = matchOne(lang, head.slice(0, i)); if (t) { const ch = matchOne(lang, head.slice(i + 2)) ?? (head.slice(i + 2) === 'nicht rechtzeitig reagiert' ? (lang === 'en' ? 'not answered in time' : 'не ответили вовремя') : head.slice(i + 2)); return `${t}: ${ch} → ${eff}.`; } }
  }
  const nr = /^(.*): nicht reagiert$/.exec(text); if (nr) { const tt = matchOne(lang, nr[1]); if (tt) return `${tt}: ${lang === 'en' ? 'not answered' : 'без ответа'}`; }
  const direct = matchOne(lang, text); if (direct) return direct;
  if (/^[^\s]+ [+−][\d.,]+$/.test(text) || FX_WORDS[text]) return fxPart(lang, text);
  return text;
}
