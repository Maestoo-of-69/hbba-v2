import assert from "node:assert/strict";
import test from "node:test";
import { analyzeSymptoms, ConsistencyError, type AnalysisInput } from "./expert-engine.js";
import { ALLOWED_SOURCE_HOSTS, PAGES } from "./knowledge/sources.js";
import { RED_FLAG_DEFINITIONS, RULES, ZONE_READING } from "./knowledge/rules.js";

const analyze = (zones: AnalysisInput["zones"], symptoms: string, attachmentText?: string) =>
  analyzeSymptoms({ zones, symptoms, redFlags: [], attachmentText });

// --- Ported from the original engine (with its fixes) ---

test("routes a knee complaint to an orthopedist", () => {
  const result = analyze(["knees_legs"], "После тренировки ноет колено и боль усиливается при ходьбе");
  assert.equal(result.specialist, "Травматолог-ортопед");
  assert.equal(result.riskLevel, "URGENT");
});

test("red flags always produce emergency priority", () => {
  const result = analyzeSymptoms({ zones: ["chest"], symptoms: "Боль в грудной клетке", redFlags: ["chest_pressure"] });
  assert.equal(result.riskLevel, "EMERGENCY");
  assert.equal(result.specialist, "Бригада скорой медицинской помощи");
});

test("detects contradictory body zone", () => {
  assert.throws(() => analyze(["head"], "Сильно ноет колено"), ConsistencyError);
});

test("recognizes ENT symptom context", () => {
  assert.equal(analyze(["head"], "Стреляет в ухе после насморка").specialist, "Оториноларинголог (ЛОР)");
});

test("stem 'ног' does not match inside 'немного'", () => {
  assert.doesNotThrow(() => analyze(["chest"], "Трудно дышать уже немного дней, колет"));
  assert.notEqual(analyze(["chest"], "Трудно дышать уже немного дней, колет").specialist, "Травматолог-ортопед");
});

test("'сухость' is not an ear complaint", () => {
  assert.equal(analyze(["abdomen"], "Сухость во рту и тянет живот").specialist, "Терапевт / Гастроэнтеролог");
});

test("'ушёл' and 'ушиб' are not ear words", () => {
  assert.equal(analyze(["head"], "Ушёл с работы, болит голова").specialist, "Невролог");
  assert.equal(analyze(["head"], "Ушиб головы, болит голова").specialist, "Невролог");
});

test("'приступ' does not trigger the dull-pain insight", () => {
  assert.ok(!analyze(["head"], "Приступ боли в голове").insights.some((text) => text.startsWith("Ноющий")));
});

test("'потеря сознания не было' is not an emergency", () => {
  assert.notEqual(analyze(["head"], "Потеря сознания не было, просто болит голова").riskLevel, "EMERGENCY");
});

test("negation before the phrase ('без потери сознания') is not an emergency", () => {
  assert.notEqual(analyze(["head"], "Болит голова, без потери сознания").riskLevel, "EMERGENCY");
});

test("a comma breaks negation", () => {
  assert.equal(analyze(["head"], "Нет, потеря сознания была").riskLevel, "EMERGENCY");
});

test("'внезапная потеря сознания' is an emergency", () => {
  assert.equal(analyze(["head"], "Внезапная потеря сознания").riskLevel, "EMERGENCY");
});

test("'не могу дышать' is an emergency even with another zone selected", () => {
  const result = analyze(["head"], "Не могу дышать");
  assert.equal(result.riskLevel, "EMERGENCY");
  assert.equal(result.specialist, "Бригада скорой медицинской помощи");
});

test("'дышать' counts as a chest word ('больно дышать' is pain, not breathlessness)", () => {
  assert.doesNotThrow(() => analyze(["chest"], "Больно дышать"));
  assert.throws(() => analyze(["head"], "Больно дышать"), ConsistencyError);
});

test("attached document mentioning another zone does not block analysis", () => {
  assert.equal(analyze(["head"], "Болит голова", "Ранее была травма колена, назначен ортез").specialist, "Невролог");
});

test("symptoms mentioning another zone still throw", () => {
  assert.throws(() => analyze(["head"], "Сильно ноет колено", "Болит голова"), ConsistencyError);
});

test("'не проходит' stays urgent (its own 'не' is not a negation)", () => {
  assert.equal(analyze(["head"], "Боль в голове не проходит").riskLevel, "URGENT");
});

// --- New: breathing difficulty is at least URGENT ---

test("shortness of breath is at least URGENT", () => {
  for (const text of ["Одышка при подъёме по лестнице", "Трудно дышать второй день", "Задыхаюсь при ходьбе", "Тяжело дышать по ночам"]) {
    const result = analyze(["chest"], text);
    assert.equal(result.riskLevel, "URGENT", text);
    assert.ok(result.basis.some((item) => item.ruleId === "text-breathing-difficulty"), text);
  }
});

test("breathing difficulty with an unrelated zone still gives a result", () => {
  const result = analyze(["head"], "Болит голова и трудно дышать");
  assert.equal(result.riskLevel, "URGENT");
  assert.equal(result.specialist, "Терапевт / Пульмонолог");
});

test("negated breathlessness stays PLANNED", () => {
  assert.equal(analyze(["abdomen"], "Тянет живот, одышки нет").riskLevel, "PLANNED");
  assert.equal(analyze(["abdomen"], "Ноет живот, без одышки").riskLevel, "PLANNED");
});

test("air hunger at rest is an emergency", () => {
  assert.equal(analyze(["chest"], "Не хватает воздуха даже в покое").riskLevel, "EMERGENCY");
});

test("'опухоль' is not a swelling complaint", () => {
  assert.equal(analyze(["knees_legs"], "Ноет колено, опухоль исключили").riskLevel, "PLANNED");
});

// --- New: every level is backed by sources ---

test("each fired rule comes with its sources and the result has 1–3 references", () => {
  const result = analyzeSymptoms({ zones: ["chest"], symptoms: "Одышка и боль в груди", redFlags: ["face_asymmetry"] });
  assert.equal(result.riskLevel, "EMERGENCY");
  assert.ok(result.basis.length >= 2);
  for (const item of result.basis) assert.ok(item.sources.length > 0, item.ruleId);
  assert.ok(result.references.length >= 1 && result.references.length <= 3);
  assert.equal(result.references[0]!.id, "medlineplus-stroke");
});

test("further reading skips pages about other body zones", () => {
  const result = analyze(["knees_legs"], "Колено опухло после пробежки");
  assert.equal(result.riskLevel, "URGENT");
  const ids = result.references.map((page) => page.id);
  assert.ok(ids.includes("medlineplus-knee-pain"));
  assert.ok(!ids.includes("medlineplus-shoulder-pain"), ids.join(","));
  // the rule's own explanation still lists every page it cites
  assert.ok(result.basis[0]!.sources.some((page) => page.id === "medlineplus-shoulder-pain"));
});

test("a PLANNED result still offers reading for the chosen zone", () => {
  const result = analyze(["lower_back"], "Тянет поясницу после долгого сидения");
  assert.equal(result.riskLevel, "PLANNED");
  assert.equal(result.basis[0]!.ruleId, "no-warning-signs");
  assert.deepEqual(result.references.map((page) => page.id), ["msd-low-back-pain", "nice-low-back-pain"]);
});

test("knowledge base: every rule has a basis and real, clean source pages", () => {
  for (const rule of RULES) {
    assert.ok(rule.basis.length > 40, rule.id);
    assert.ok(rule.sources.length > 0, rule.id);
    assert.ok(Boolean(rule.redFlag) !== Boolean(rule.phrases), `${rule.id}: exactly one trigger`);
    // NICE pages were verified by title only, so they never back a specific criterion.
    assert.ok(rule.sources.every((id) => !id.startsWith("nice-")), rule.id);
  }
  for (const flag of RED_FLAG_DEFINITIONS) {
    assert.ok(RULES.some((rule) => rule.redFlag === flag.id), `no rule for red flag ${flag.id}`);
  }
  const pageIds = [...RULES.flatMap((rule) => rule.sources), ...Object.values(ZONE_READING).flat()];
  for (const id of pageIds) assert.ok(id in PAGES, id);
  for (const page of Object.values(PAGES)) {
    const url = new URL(page.url);
    assert.equal(url.protocol, "https:", page.url);
    assert.ok((ALLOWED_SOURCE_HOSTS as readonly string[]).includes(url.hostname), page.url);
    assert.equal(url.search, "", `tracking or query string in ${page.url}`);
    assert.equal(url.hash, "", page.url);
  }
});
