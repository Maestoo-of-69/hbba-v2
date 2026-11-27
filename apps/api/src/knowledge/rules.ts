import type { PageId } from "./sources.js";

// Triage rules. Each rule says what HBBA looks for, what level it sets, and
// which reference pages state that criterion. `basis` is our own paraphrase of
// those pages (never a quote). A rule without a fitting page would be an "HBBA
// rule" with no sources; every rule below has at least one verified page.

export const RED_FLAG_DEFINITIONS = [
  { id: "limb_weakness", label: "Онемение или нарастающая слабость в конечностях" },
  { id: "dizziness_nausea", label: "Сильное головокружение, тошнота или потемнение в глазах" },
  { id: "acute_breathing", label: "Резкая боль при вдохе, выдохе или нагрузке" },
  { id: "chest_pressure", label: "Давящая боль за грудиной или нехватка воздуха" },
  { id: "face_asymmetry", label: "Внезапная асимметрия лица или нарушение речи" },
  { id: "loss_consciousness", label: "Потеря сознания или спутанность" },
] as const;

export type RedFlagId = (typeof RED_FLAG_DEFINITIONS)[number]["id"];

export type Rule = {
  id: string;
  level: "URGENT" | "EMERGENCY";
  /** What HBBA found, shown to the user. */
  finding: string;
  /** Paraphrase of what the cited pages say. */
  basis: string;
  sources: PageId[];
  /** Fires when the user ticks this red flag... */
  redFlag?: RedFlagId;
  /** ...or when one of these phrases appears, not negated (see expert-engine). */
  phrases?: string[];
  /** Whole-body symptom: not tied to one zone, so the zone check is skipped. */
  systemic?: boolean;
};

export const RULES: Rule[] = [
  // --- Red flags ticked by the user: always EMERGENCY ---
  {
    id: "flag-limb-weakness",
    level: "EMERGENCY",
    redFlag: "limb_weakness",
    finding: "Отмечено онемение или нарастающая слабость в конечностях",
    basis: "MedlinePlus советует ехать в больницу или вызывать скорую, если онемение сопровождается слабостью или невозможностью двигать конечностью. Внезапная слабость одной стороны тела — один из признаков инсульта.",
    sources: ["medlineplus-numbness", "medlineplus-stroke"],
  },
  {
    id: "flag-dizziness",
    level: "EMERGENCY",
    redFlag: "dizziness_nausea",
    finding: "Отмечено сильное головокружение, тошнота или потемнение в глазах",
    basis: "MedlinePlus относит к экстренным головокружение вместе с болью в груди, перебоями сердца, одышкой, слабостью, изменением зрения или речи, а также обморок с долгим возвращением в сознание.",
    sources: ["medlineplus-dizziness", "medlineplus-fainting"],
  },
  {
    id: "flag-acute-breathing",
    level: "EMERGENCY",
    redFlag: "acute_breathing",
    finding: "Отмечена резкая боль при вдохе, выдохе или нагрузке",
    basis: "MedlinePlus советует вызывать скорую при внезапной острой боли в груди вместе с одышкой. MSD Manuals относит одышку и боль в груди к тревожным признакам, при которых нужна срочная помощь.",
    sources: ["medlineplus-chest-pain", "msd-chest-pain"],
  },
  {
    id: "flag-chest-pressure",
    level: "EMERGENCY",
    redFlag: "chest_pressure",
    finding: "Отмечена давящая боль за грудиной или нехватка воздуха",
    basis: "MedlinePlus и MSD Manuals советуют сразу вызывать скорую при сжимающей или давящей боли в груди, особенно если она отдаёт в руку, челюсть или спину и сопровождается одышкой, потливостью или тошнотой. ВОЗ называет те же симптомы признаками инфаркта.",
    sources: ["medlineplus-chest-pain", "msd-chest-pain", "who-cvd"],
  },
  {
    id: "flag-face-asymmetry",
    level: "EMERGENCY",
    redFlag: "face_asymmetry",
    finding: "Отмечена внезапная асимметрия лица или нарушение речи",
    basis: "Это признаки инсульта по шкале F.A.S.T. (лицо, рука, речь, время): MedlinePlus советует немедленно вызвать скорую, ВОЗ называет инсульт неотложным состоянием.",
    sources: ["medlineplus-stroke", "who-stroke"],
  },
  {
    id: "flag-loss-consciousness",
    level: "EMERGENCY",
    redFlag: "loss_consciousness",
    finding: "Отмечена потеря сознания или спутанность",
    basis: "MedlinePlus советует вызывать скорую, если человек не приходит в себя за пару минут, если обморок сопровождается болью в груди, перебоями сердца, нарушением речи или зрения. ВОЗ включает потерю сознания в список симптомов инсульта.",
    sources: ["medlineplus-fainting", "who-cvd"],
  },

  // --- Emergency phrases in the description ---
  {
    id: "text-unconscious",
    level: "EMERGENCY",
    phrases: ["потеря сознания", "потери сознания", "потерял сознан", "потеряла сознан", "терял сознан", "теряла сознан"],
    finding: "В описании упомянута потеря сознания",
    basis: "MedlinePlus советует вызывать скорую, если человек долго не приходит в себя или потеря сознания сопровождается болью в груди, перебоями сердца, нарушением речи, зрения или движений.",
    sources: ["medlineplus-fainting"],
    systemic: true,
  },
  {
    id: "text-cannot-breathe",
    level: "EMERGENCY",
    phrases: ["не могу дышать", "нехватка воздуха", "не хватает воздуха", "задыхаюсь в покое", "не могу говорить из-за одышки"],
    finding: "В описании — нехватка воздуха или невозможность дышать",
    basis: "MedlinePlus советует вызывать скорую, если затруднённое дыхание началось внезапно или мешает дышать и говорить. MSD Manuals советует сразу ехать в больницу при одышке в покое.",
    sources: ["medlineplus-breathing", "msd-shortness-of-breath"],
    systemic: true,
  },
  {
    id: "text-chest-pressure",
    level: "EMERGENCY",
    phrases: ["давит за грудиной", "давящая боль за грудиной", "давящая боль в груд", "сжимающая боль в груд", "сдавливает груд", "давит в груд"],
    finding: "В описании — давящая или сжимающая боль в груди",
    basis: "MedlinePlus и MSD Manuals советуют сразу вызывать скорую при сжимающей или давящей боли в груди и не ехать в больницу за рулём самостоятельно.",
    sources: ["medlineplus-chest-pain", "msd-chest-pain"],
    systemic: true,
  },
  {
    id: "text-stroke-signs",
    level: "EMERGENCY",
    phrases: ["асимметрия лица", "перекосило лицо", "нарушение речи", "невнятная речь", "внезапное онемение", "внезапная слабость"],
    finding: "В описании есть возможные признаки инсульта",
    basis: "MedlinePlus и ВОЗ относят к признакам инсульта внезапную асимметрию лица, слабость или онемение одной стороны тела и нарушение речи; при подозрении на инсульт важна каждая минута.",
    sources: ["medlineplus-stroke", "who-stroke"],
    systemic: true,
  },
  {
    id: "text-thunderclap-headache",
    level: "EMERGENCY",
    phrases: ["громоподобн", "внезапная сильнейшая головная боль", "самая сильная головная боль", "самая сильная боль в жизни"],
    finding: "В описании — внезапная сильнейшая головная боль",
    basis: "MedlinePlus советует вызывать скорую при внезапной, «взрывной» или самой сильной в жизни головной боли; MSD Manuals также называет внезапную громоподобную боль поводом немедленно обратиться к врачу.",
    sources: ["medlineplus-headache", "msd-headache"],
  },
  {
    id: "text-gi-bleeding",
    level: "EMERGENCY",
    phrases: ["рвота кровью", "рвота с кровью", "кровь в стуле", "черный стул", "кровь в кале"],
    finding: "В описании — кровь в рвоте или стуле",
    basis: "MedlinePlus советует сразу обращаться за помощью или вызывать скорую при боли в животе с рвотой кровью или кровью в стуле.",
    sources: ["medlineplus-abdominal-pain"],
  },
  {
    id: "text-bladder-control",
    level: "EMERGENCY",
    phrases: ["недержание мочи", "недержание кала", "не могу помочиться", "потеря контроля над мочеиспусканием"],
    finding: "В описании — нарушение контроля мочеиспускания или стула",
    basis: "MedlinePlus советует вызывать скорую при потере контроля над мочевым пузырём или кишечником вместе с онемением; MSD Manuals относит это к признакам поражения нервов при боли в пояснице, требующим немедленного осмотра.",
    sources: ["medlineplus-numbness", "msd-low-back-pain"],
    systemic: true,
  },

  // --- Urgent: see a doctor within 24 hours ---
  {
    id: "text-breathing-difficulty",
    level: "URGENT",
    phrases: ["одышк", "задыха", "трудно дышать", "тяжело дышать", "затрудненное дыхание", "затруднено дыхание", "дыхание затруднено", "дышать тяжело", "дышать трудно"],
    finding: "В описании — одышка или затруднённое дыхание",
    basis: "MedlinePlus советует обратиться к врачу при одышке в покое, при малейшей нагрузке, по ночам или при заметном ухудшении привычной одышки. MSD Manuals советует людям с одышкой показаться врачу как можно скорее, а при одышке в покое — сразу ехать в больницу.",
    sources: ["medlineplus-breathing", "msd-shortness-of-breath"],
    systemic: true,
  },
  {
    id: "text-chest-pain",
    level: "URGENT",
    phrases: ["боль в груд", "боли в груд", "болит в груд", "болит груд", "боль за грудин", "болит за грудин", "грудная боль"],
    finding: "В описании — боль в груди",
    basis: "MSD Manuals советует при новой боли в груди обращаться за неотложной помощью, а MedlinePlus — к врачу, если сильная боль в груди не проходит. При давящей боли, одышке, потливости или боли, отдающей в руку или челюсть, нужна скорая.",
    sources: ["msd-chest-pain", "medlineplus-chest-pain"],
  },
  {
    id: "text-fever",
    level: "URGENT",
    phrases: ["высокая температура", "высокой температур", "температура 38", "температура 39", "температура 40", "температура выше 38", "лихорад", "жар$"],
    finding: "В описании — высокая температура",
    basis: "MedlinePlus в статьях о боли в животе, колене и плече советует обратиться к врачу, если боль сопровождается температурой, покраснением или отёком.",
    sources: ["medlineplus-abdominal-pain", "medlineplus-knee-pain", "medlineplus-shoulder-pain"],
    systemic: true,
  },
  {
    id: "text-injury",
    level: "URGENT",
    phrases: ["после падения", "после удара", "ушиб голов", "травма голов", "после травмы"],
    finding: "Симптомы появились после травмы или падения",
    basis: "MedlinePlus советует сразу обращаться за помощью при головной боли после травмы головы и ехать в отделение неотложной помощи после серьёзной травмы плеча с сильной болью и отёком.",
    sources: ["medlineplus-headache", "medlineplus-shoulder-pain"],
  },
  {
    id: "text-swelling",
    level: "URGENT",
    phrases: ["сильный отек", "сильно отек", "сильно опух", "опух$", "опухл", "отекло", "отек и покраснение"],
    finding: "В описании — выраженный отёк",
    basis: "MedlinePlus советует обратиться к врачу при сильном отёке, покраснении или повышении температуры в области сустава.",
    sources: ["medlineplus-knee-pain", "medlineplus-shoulder-pain"],
  },
  {
    id: "text-worsening",
    level: "URGENT",
    phrases: ["усиливается", "нарастает", "становится хуже", "все хуже", "хуже с каждым", "не проходит"],
    finding: "Симптомы усиливаются или не проходят",
    basis: "MedlinePlus советует обратиться за помощью, если головная боль усиливается в течение суток, если сильная боль в груди не проходит, а боль в колене сохраняется после 3 дней домашнего лечения.",
    sources: ["medlineplus-headache", "medlineplus-chest-pain", "medlineplus-knee-pain"],
  },
  {
    id: "text-vomiting",
    level: "URGENT",
    phrases: ["рвот", "рвет", "не держится еда", "не могу пить"],
    finding: "В описании — рвота",
    basis: "MedlinePlus советует связаться с врачом, если при боли в животе не удаётся удержать еду или жидкость.",
    sources: ["medlineplus-abdominal-pain"],
  },
  {
    id: "text-cannot-bear-weight",
    level: "URGENT",
    phrases: ["не могу наступить", "не могу встать на ногу", "не могу опереться", "заклинило колено", "колено заклинило", "колено подкашивается"],
    finding: "Невозможно опереться на ногу или сустав заклинивает",
    basis: "MedlinePlus советует обратиться к врачу, если невозможно опереться на ногу, колено подкашивается, заклинивает или выглядит деформированным.",
    sources: ["medlineplus-knee-pain"],
  },
  {
    id: "text-fainting",
    level: "URGENT",
    phrases: ["обморок", "упал в обморок", "упала в обморок", "потемнело в глазах"],
    finding: "В описании — обморок или предобморочное состояние",
    basis: "MedlinePlus советует вскоре показаться врачу после первого в жизни обморока, частых обмороков или обморока с новыми симптомами, а при долгом возвращении в сознание — вызывать скорую.",
    sources: ["medlineplus-fainting"],
    systemic: true,
  },
];

/** "Further reading" pages by body zone, used when no rule fired. */
export const ZONE_READING: Record<string, PageId[]> = {
  head: ["medlineplus-headache", "msd-headache", "nice-headaches"],
  neck: ["medlineplus-neck"],
  shoulders_arms: ["medlineplus-shoulder-pain"],
  chest: ["medlineplus-chest-pain", "msd-chest-pain", "nice-chest-pain"],
  abdomen: ["medlineplus-abdominal-pain"],
  lower_back: ["msd-low-back-pain", "nice-low-back-pain"],
  pelvis: ["medlineplus-hip"],
  knees_legs: ["medlineplus-knee-pain"],
  ankles_feet: ["medlineplus-foot"],
};
