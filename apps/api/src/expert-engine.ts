import { RED_FLAG_DEFINITIONS, RULES, ZONE_READING, type RedFlagId, type Rule } from "./knowledge/rules.js";
import { pageRef, type PageId, type SourceRef } from "./knowledge/sources.js";

export { RED_FLAG_DEFINITIONS } from "./knowledge/rules.js";

export const ZONE_DEFINITIONS = [
  { id: "head", label: "Голова / Виски / Затылок", category: "head_neck" },
  { id: "neck", label: "Шея / Шейный отдел", category: "head_neck" },
  { id: "shoulders_arms", label: "Плечи / Руки", category: "upper_limbs" },
  { id: "chest", label: "Грудная клетка", category: "chest" },
  { id: "abdomen", label: "Живот", category: "abdomen" },
  { id: "lower_back", label: "Поясница / Крестец", category: "back_pelvis" },
  { id: "pelvis", label: "Таз / Тазобедренный сустав", category: "back_pelvis" },
  { id: "knees_legs", label: "Колени / Ноги", category: "lower_limbs" },
  { id: "ankles_feet", label: "Голеностоп / Стопа", category: "lower_limbs" },
] as const;

export type ZoneId = (typeof ZONE_DEFINITIONS)[number]["id"];
export type RiskLevel = "PLANNED" | "URGENT" | "EMERGENCY";

export type AnalysisInput = {
  zones: ZoneId[];
  symptoms: string;
  redFlags: RedFlagId[];
  attachmentText?: string;
};

/** One reason for the risk level, with the pages that support it. */
export type BasisItem = {
  ruleId: string;
  level: RiskLevel;
  finding: string;
  basis: string;
  sources: SourceRef[];
};

export type ExpertResult = {
  riskLevel: RiskLevel;
  urgency: string;
  specialist: string;
  summary: string;
  basis: BasisItem[];
  references: SourceRef[];
  insights: string[];
  possibleFactors: string[];
  actions: string[];
  avoid: string[];
  selectedZoneLabels: string[];
  redFlagLabels: string[];
  dataQuality: "Базовая" | "Достаточная" | "Подробная";
  disclaimer: string;
};

// ---------------------------------------------------------------------------
// Text matching
// ---------------------------------------------------------------------------

/** Lowercase, "ё" -> "е", collapse whitespace. Safe to call twice. */
export function normalizeText(text: string): string {
  return text.toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/\s+/g, " ").trim();
}

/**
 * Regex that finds `term` at the START of a word: "ног" matches "нога" but not
 * "немного". A trailing "$" in the term also requires the word to end there.
 */
function termRegex(term: string, flags: string): RegExp {
  const exactEnd = term.endsWith("$");
  const body = normalizeText(exactEnd ? term.slice(0, -1) : term);
  const escaped = body.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<!\\p{L})${escaped}${exactEnd ? "(?!\\p{L})" : ""}`, flags + "u");
}

function includesAny(text: string, terms: readonly string[]): boolean {
  const normalized = normalizeText(text);
  return terms.some((term) => termRegex(term, "").test(normalized));
}

// A negation right before or right after a phrase. Only whitespace (and at most
// one extra word) may sit between: "нет у ...", "одышки нет", "без потери сознания".
// A comma or period breaks the link.
const NEGATED_BEFORE = /(?<!\p{L})(?:нет|без|не было)\s+(?:\p{L}+\s+)?$/u;
const NEGATED_AFTER = /^[\s,—–-]*(?:\p{L}+[\s,—–-]+)?(?:не было|нету?|отсутствуют?)(?!\p{L})/u;

/**
 * True if at least one occurrence of a phrase is NOT negated.
 * Safety choice: when unsure we flag, because a false alarm is safer than a
 * missed emergency. Phrases that start with "не" ("не могу дышать") keep
 * their own "не" and are never treated as negated.
 */
export function hasUnnegatedPhrase(text: string, phrases: readonly string[]): boolean {
  const normalized = normalizeText(text);
  return phrases.some((phrase) => {
    const startsWithNe = normalizeText(phrase).startsWith("не ");
    for (const match of normalized.matchAll(termRegex(phrase, "g"))) {
      if (startsWithNe) return true;
      const end = match.index + match[0].length;
      const wordTail = normalized.slice(end).match(/^\p{L}*/u)![0];
      const after = normalized.slice(end + wordTail.length);
      const before = normalized.slice(0, match.index);
      if (!NEGATED_BEFORE.test(before) && !NEGATED_AFTER.test(after)) return true;
    }
    return false;
  });
}

// ---------------------------------------------------------------------------
// Zone consistency
// ---------------------------------------------------------------------------

// "уши$" avoids "ушиб", "уха$" avoids "ухаживать"; "уше"/"ушл" would match "ушел".
const EAR_WORDS = ["ухо", "уха$", "уху$", "ухе$", "уши$", "ушей", "ушах", "ушн"];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  head_neck: ["голов", "висок", "височн", "затыл", "глаз", ...EAR_WORDS, "макуш", "шея", "шею", "шеи$", "шее$", "шейн"],
  upper_limbs: ["плеч", "рук", "локт", "кист", "предплеч"],
  chest: ["груд", "межреб", "сердц", "сердеч", "дыш", "дыхан", "одышк"],
  abdomen: ["живот", "желуд", "кишеч", "подребер", "тошнот"],
  back_pelvis: ["поясниц", "спин", "крест", "таз", "ягод", "бедр"],
  lower_limbs: ["ног", "колен", "стоп", "голен", "пятк", "икр"],
};

const CATEGORY_NAMES: Record<string, string> = {
  head_neck: "голова / шея",
  upper_limbs: "плечи / руки",
  chest: "грудная клетка",
  abdomen: "живот",
  back_pelvis: "поясница / таз",
  lower_limbs: "ноги / стопы",
};

export class ConsistencyError extends Error {
  constructor(public readonly details: { selected: string[]; mentioned: string[] }) {
    super("Выбранная зона не совпадает с описанием симптомов");
  }
}

function validateConsistency(zones: ZoneId[], text: string): void {
  const selected = new Set<string>(zones.map((id) => ZONE_DEFINITIONS.find((zone) => zone.id === id)!.category));
  const mentioned = Object.keys(CATEGORY_KEYWORDS).filter((category) => includesAny(text, CATEGORY_KEYWORDS[category]!));
  if (selected.size > 0 && mentioned.length > 0 && !mentioned.some((category) => selected.has(category))) {
    throw new ConsistencyError({
      selected: [...selected].map((category) => CATEGORY_NAMES[category] ?? category),
      mentioned: mentioned.map((category) => CATEGORY_NAMES[category] ?? category),
    });
  }
}

// ---------------------------------------------------------------------------
// Rules -> risk level, basis and references
// ---------------------------------------------------------------------------

function ruleFires(rule: Rule, text: string, redFlags: RedFlagId[]): boolean {
  if (rule.redFlag) return redFlags.includes(rule.redFlag);
  return rule.phrases ? hasUnnegatedPhrase(text, rule.phrases) : false;
}

const LEVEL_ORDER: Record<RiskLevel, number> = { EMERGENCY: 0, URGENT: 1, PLANNED: 2 };

// A page listed for some body zone is about that zone (knee, shoulder...). It is
// "further reading" only when one of the chosen zones lists it; whole-body pages
// (breathing, stroke, fainting) are listed for no zone and always fit.
const ZONE_PAGES = new Set<PageId>(Object.values(ZONE_READING).flat());

function pickReferences(fired: Rule[], zones: ZoneId[], extra: PageId[]): SourceRef[] {
  const chosenZonePages = new Set<PageId>(zones.flatMap((zone) => ZONE_READING[zone] ?? []));
  const ids: PageId[] = [];
  const add = (id: PageId) => {
    const offTopic = ZONE_PAGES.has(id) && !chosenZonePages.has(id) && !extra.includes(id);
    if (!offTopic && !ids.includes(id)) ids.push(id);
  };
  // First page of each fired rule, then the rest of their pages, then topic pages.
  fired.forEach((rule) => rule.sources[0] && add(rule.sources[0]));
  fired.forEach((rule) => rule.sources.forEach(add));
  extra.forEach(add);
  zones.forEach((zone) => (ZONE_READING[zone] ?? []).forEach(add));
  return ids.slice(0, 3).map(pageRef);
}

function chooseSpecialist(text: string, zones: ZoneId[], riskLevel: RiskLevel, fired: Rule[]): string {
  if (riskLevel === "EMERGENCY") return "Бригада скорой медицинской помощи";
  if (fired.some((rule) => rule.id === "text-breathing-difficulty")) return "Терапевт / Пульмонолог";
  if (fired.some((rule) => rule.id === "text-chest-pain")) return "Кардиолог / Терапевт";
  if (includesAny(text, [...EAR_WORDS, "отит", "насмор", "горл", "синус", "гаймор"])) return "Оториноларинголог (ЛОР)";
  if (includesAny(text, ["зуб", "челюст", "внчс", "прикус", "жеван"])) return "Стоматолог-гнатолог";
  if (zones.includes("chest")) return "Кардиолог / Терапевт";
  if (zones.includes("abdomen")) return "Терапевт / Гастроэнтеролог";
  if (zones.some((zone) => ["shoulders_arms", "lower_back", "pelvis", "knees_legs", "ankles_feet"].includes(zone))) {
    return includesAny(text, ["онем", "прострел", "мураш", "слабост"]) ? "Невролог" : "Травматолог-ортопед";
  }
  if (zones.some((zone) => zone === "head" || zone === "neck")) return "Невролог";
  return "Терапевт";
}

const URGENCY: Record<RiskLevel, string> = {
  EMERGENCY: "Экстренно — нужна немедленная помощь",
  URGENT: "Срочно — осмотр в течение 24 часов",
  PLANNED: "Планово — запишитесь на очную консультацию",
};

export function analyzeSymptoms(input: AnalysisInput): ExpertResult {
  const symptomsText = normalizeText(input.symptoms);
  const combinedText = normalizeText(`${input.symptoms} ${input.attachmentText ?? ""}`);

  // The zone check reads the user's own words only (an attached document may
  // mention other body parts). It is skipped for emergencies and whole-body
  // symptoms: "не могу дышать" or "одышка" with the head zone must still get a result.
  const skipZoneCheck = RULES.some(
    (rule) => rule.phrases && (rule.level === "EMERGENCY" || rule.systemic) && hasUnnegatedPhrase(symptomsText, rule.phrases),
  );
  if (!skipZoneCheck) validateConsistency(input.zones, symptomsText);

  const fired = RULES.filter((rule) => ruleFires(rule, combinedText, input.redFlags)).sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level],
  );
  const riskLevel: RiskLevel = fired[0]?.level ?? "PLANNED";
  const specialist = chooseSpecialist(combinedText, input.zones, riskLevel, fired);

  const basis: BasisItem[] = fired.map((rule) => ({
    ruleId: rule.id,
    level: rule.level,
    finding: rule.finding,
    basis: rule.basis,
    sources: rule.sources.map(pageRef),
  }));
  if (basis.length === 0) {
    basis.push({
      ruleId: "no-warning-signs",
      level: "PLANNED",
      finding: "Экстренных и срочных признаков из базы правил не найдено",
      basis: "Ни одно правило с признаками скорой или срочной помощи не сработало, поэтому HBBA советует плановую очную консультацию. Если состояние изменится, пройдите оценку заново.",
      sources: [],
    });
  }
  const references = pickReferences(fired, input.zones, specialist.startsWith("Оториноларинголог") ? ["medlineplus-ear-infections"] : []);

  const insights: string[] = [];
  if (includesAny(combinedText, ["тян", "ноет", "ноющ", "туп"])) {
    insights.push("Ноющий или тянущий характер часто сопровождает мышечно-фасциальную перегрузку; точную причину устанавливает очный осмотр.");
  }
  if (includesAny(combinedText, ["стрел", "остр", "колющ", "колет", "резк"])) {
    insights.push("Острый или простреливающий характер может быть связан с раздражением нервных структур либо повреждением тканей.");
  }
  if (includesAny(combinedText, [...EAR_WORDS, "насмор", "горл"])) {
    insights.push("Сочетание боли в области уха с симптомами простуды требует исключить воспаление ЛОР-органов.");
  }
  if (includesAny(combinedText, ["зуб", "челюст", "внчс", "жеван"])) {
    insights.push("Связь с жеванием или челюстью может указывать на стоматологический фактор или дисфункцию ВНЧС.");
  }
  if (includesAny(combinedText, ["голов", "затыл", "макуш"])) {
    insights.push("Боль в голове и затылке нередко усиливается при перенапряжении мышц шеи, недосыпе и долгой работе за экраном.");
  }
  if (insights.length === 0) {
    insights.push("Зафиксирован локализованный дискомфорт. Для определения причины важны осмотр, динамика симптомов и анамнез.");
  }

  const possibleFactors = ["Долгая статическая нагрузка, неудобная поза или непривычная физическая активность."];
  if (includesAny(combinedText, ["после нагруз", "спорт", "поднял", "трениров"])) {
    possibleFactors.push("Перегрузка мышц, сухожилий или суставно-связочного аппарата.");
  }
  if (includesAny(combinedText, ["стресс", "недосып", "устал"])) {
    possibleFactors.push("Недосып и стресс могут усиливать мышечное напряжение и восприятие боли.");
  }

  let actions = [
    "Ограничьте нагрузку на беспокоящую область и следите за изменением симптомов.",
    "Запишите время начала, силу боли по шкале 0–10 и то, что её усиливает.",
    `Запланируйте консультацию: ${specialist}.`,
  ];
  let avoid = [
    "Не выполняйте упражнения и резкие движения через боль.",
    "Не начинайте приём лекарств и не прогревайте область без рекомендации специалиста.",
  ];
  if (riskLevel === "URGENT") {
    actions = [
      "Обратитесь к врачу или в неотложную помощь в течение ближайших суток.",
      "Если состояние резко ухудшится, вызывайте скорую, не дожидаясь приёма.",
      "Подготовьте список симптомов, лекарств и хронических заболеваний.",
    ];
  }
  if (riskLevel === "EMERGENCY") {
    actions = [
      "Немедленно вызовите скорую помощь: 103 или 112.",
      "Не оставайтесь один, сообщите близким о своём состоянии.",
      "Примите безопасное положение и следуйте указаниям диспетчера.",
    ];
    avoid = [
      "Не садитесь за руль сами.",
      "Не ждите, что опасные симптомы пройдут, и не откладывайте вызов помощи.",
    ];
  }

  const textDetail = input.symptoms.trim().length + (input.attachmentText?.trim().length ?? 0);

  return {
    riskLevel,
    urgency: URGENCY[riskLevel],
    specialist,
    summary:
      riskLevel === "EMERGENCY"
        ? "Найдены признаки, при которых дистанционной оценки недостаточно. Нужна немедленная очная помощь."
        : riskLevel === "URGENT"
          ? "Найдены признаки, при которых справочные источники советуют показаться врачу в ближайшее время."
          : "Срочных признаков не найдено. Профиль специалиста подобран по выбранным зонам и описанию.",
    basis,
    references,
    insights,
    possibleFactors,
    actions,
    avoid,
    selectedZoneLabels: input.zones.map((id) => ZONE_DEFINITIONS.find((zone) => zone.id === id)?.label ?? id),
    redFlagLabels: input.redFlags.map((id) => RED_FLAG_DEFINITIONS.find((flag) => flag.id === id)?.label ?? id),
    dataQuality: textDetail > 250 ? "Подробная" : textDetail > 60 ? "Достаточная" : "Базовая",
    disclaimer:
      "HBBA выполняет первичный информационный триаж и не ставит диагноз. Решение о лечении принимает врач после очного осмотра. Ссылки на MedlinePlus, MSD Manuals, NICE и WHO даны для справки; HBBA не связан с этими организациями.",
  };
}
