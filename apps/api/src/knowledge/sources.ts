// Reference pages the triage rules cite.
// Every URL below was opened and checked on 2026-11-27 (status, title, topic).
// Rules may cite a page only for what that page actually says; NICE pages were
// verified by title only, so they are offered as "further reading", never as the
// basis of a specific criterion.

export type SourceOrg = "MedlinePlus" | "MSD Manuals" | "NICE" | "WHO" | "PubMed";

type Page = {
  org: SourceOrg;
  /** Page title as published (English). */
  title: string;
  /** Short Russian description of what the page covers. */
  topic: string;
  url: string;
};

export const PAGES = {
  "medlineplus-breathing": {
    org: "MedlinePlus",
    title: "Breathing difficulty",
    topic: "Затруднённое дыхание: когда вызывать скорую и когда идти к врачу",
    url: "https://medlineplus.gov/ency/article/003075.htm",
  },
  "medlineplus-chest-pain": {
    org: "MedlinePlus",
    title: "Chest pain",
    topic: "Боль в груди: причины и признаки, требующие скорой помощи",
    url: "https://medlineplus.gov/ency/article/003079.htm",
  },
  "medlineplus-headache": {
    org: "MedlinePlus",
    title: "Headache",
    topic: "Головная боль: опасные признаки и когда обращаться за помощью",
    url: "https://medlineplus.gov/ency/article/003024.htm",
  },
  "medlineplus-fainting": {
    org: "MedlinePlus",
    title: "Fainting",
    topic: "Обморок: когда это экстренная ситуация",
    url: "https://medlineplus.gov/ency/article/003092.htm",
  },
  "medlineplus-stroke": {
    org: "MedlinePlus",
    title: "Stroke",
    topic: "Инсульт: признаки F.A.S.T. и действия",
    url: "https://medlineplus.gov/stroke.html",
  },
  "medlineplus-abdominal-pain": {
    org: "MedlinePlus",
    title: "Abdominal pain",
    topic: "Боль в животе: тревожные признаки",
    url: "https://medlineplus.gov/ency/article/003120.htm",
  },
  "medlineplus-knee-pain": {
    org: "MedlinePlus",
    title: "Knee pain",
    topic: "Боль в колене: когда обращаться к врачу",
    url: "https://medlineplus.gov/ency/article/003187.htm",
  },
  "medlineplus-shoulder-pain": {
    org: "MedlinePlus",
    title: "Shoulder pain",
    topic: "Боль в плече: причины и срочные признаки",
    url: "https://medlineplus.gov/ency/article/003171.htm",
  },
  "medlineplus-numbness": {
    org: "MedlinePlus",
    title: "Numbness and tingling",
    topic: "Онемение и покалывание: когда это опасно",
    url: "https://medlineplus.gov/ency/article/003206.htm",
  },
  "medlineplus-dizziness": {
    org: "MedlinePlus",
    title: "Dizziness",
    topic: "Головокружение: сопутствующие опасные признаки",
    url: "https://medlineplus.gov/ency/article/003093.htm",
  },
  "medlineplus-ear-infections": {
    org: "MedlinePlus",
    title: "Ear Infections",
    topic: "Инфекции уха (отит): обзор темы",
    url: "https://medlineplus.gov/earinfections.html",
  },
  "medlineplus-neck": {
    org: "MedlinePlus",
    title: "Neck Injuries and Disorders",
    topic: "Травмы и заболевания шеи: обзор темы",
    url: "https://medlineplus.gov/neckinjuriesanddisorders.html",
  },
  "medlineplus-hip": {
    org: "MedlinePlus",
    title: "Hip Injuries and Disorders",
    topic: "Травмы и заболевания тазобедренного сустава: обзор темы",
    url: "https://medlineplus.gov/hipinjuriesanddisorders.html",
  },
  "medlineplus-foot": {
    org: "MedlinePlus",
    title: "Foot Injuries and Disorders",
    topic: "Травмы и заболевания стопы: обзор темы",
    url: "https://medlineplus.gov/footinjuriesanddisorders.html",
  },
  "msd-shortness-of-breath": {
    org: "MSD Manuals",
    title: "Shortness of Breath",
    topic: "Одышка: причины, тревожные признаки, обследование",
    url: "https://www.msdmanuals.com/home/lung-and-airway-disorders/symptoms-of-lung-disorders/shortness-of-breath",
  },
  "msd-chest-pain": {
    org: "MSD Manuals",
    title: "Chest Pain",
    topic: "Боль в груди: возможные причины и дифференциальная диагностика",
    url: "https://www.msdmanuals.com/home/heart-and-blood-vessel-disorders/symptoms-of-heart-and-blood-vessel-disorders/chest-pain",
  },
  "msd-headache": {
    org: "MSD Manuals",
    title: "Overview of Headache",
    topic: "Головная боль: виды, причины, тревожные признаки",
    url: "https://www.msdmanuals.com/home/brain-spinal-cord-and-nerve-disorders/headaches/overview-of-headache",
  },
  "msd-low-back-pain": {
    org: "MSD Manuals",
    title: "Low Back Pain",
    topic: "Боль в пояснице: причины и признаки поражения нервов",
    url: "https://www.msdmanuals.com/home/bone-joint-and-muscle-disorders/low-back-and-neck-pain/low-back-pain",
  },
  "nice-chest-pain": {
    org: "NICE",
    title: "Recent-onset chest pain of suspected cardiac origin: assessment and diagnosis (CG95)",
    topic: "Клиническая рекомендация: оценка недавно возникшей боли в груди",
    url: "https://www.nice.org.uk/guidance/cg95",
  },
  "nice-headaches": {
    org: "NICE",
    title: "Headaches in over 12s: diagnosis and management (CG150)",
    topic: "Клиническая рекомендация: головная боль у людей старше 12 лет",
    url: "https://www.nice.org.uk/guidance/cg150",
  },
  "nice-low-back-pain": {
    org: "NICE",
    title: "Low back pain and sciatica in over 16s: assessment and management (NG59)",
    topic: "Клиническая рекомендация: боль в пояснице и ишиас",
    url: "https://www.nice.org.uk/guidance/ng59",
  },
  "nice-stroke": {
    org: "NICE",
    title: "Stroke and transient ischaemic attack in over 16s: diagnosis and initial management (NG128)",
    topic: "Клиническая рекомендация: инсульт и ТИА",
    url: "https://www.nice.org.uk/guidance/ng128",
  },
  "who-cvd": {
    org: "WHO",
    title: "Cardiovascular diseases (CVDs) — fact sheet",
    topic: "Сердечно-сосудистые заболевания: симптомы инфаркта и инсульта",
    url: "https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)",
  },
  "who-stroke": {
    org: "WHO",
    title: "Stroke — fact sheet",
    topic: "Инсульт как неотложное состояние",
    url: "https://www.who.int/news-room/fact-sheets/detail/stroke",
  },
} as const satisfies Record<string, Page>;

export type PageId = keyof typeof PAGES;

export type SourceRef = Page & { id: PageId };

export function pageRef(id: PageId): SourceRef {
  return { id, ...PAGES[id] };
}

/** Organisations shown on the "Sources" page. */
export const ORGS: { name: SourceOrg; publisher: string; url: string; usedFor: string }[] = [
  {
    name: "MedlinePlus",
    publisher: "National Library of Medicine (NIH), США",
    url: "https://medlineplus.gov/",
    usedFor: "Симптомы и их причины, признаки, при которых нужна скорая или срочный визит к врачу.",
  },
  {
    name: "MSD Manuals",
    publisher: "MSD Manual, потребительская версия",
    url: "https://www.msdmanuals.com/",
    usedFor: "Заболевания, тревожные признаки и дифференциальная диагностика симптомов.",
  },
  {
    name: "NICE",
    publisher: "National Institute for Health and Care Excellence, Великобритания",
    url: "https://www.nice.org.uk/guidance",
    usedFor: "Клинические рекомендации и критерии направления к специалисту.",
  },
  {
    name: "WHO",
    publisher: "Всемирная организация здравоохранения",
    url: "https://www.who.int/",
    usedFor: "Международные стандарты, классификации (МКБ-11) и информационные бюллетени.",
  },
  {
    name: "PubMed",
    publisher: "National Library of Medicine (NIH), США",
    url: "https://pubmed.ncbi.nlm.nih.gov/",
    usedFor: "Научные исследования: база из более чем 40 млн ссылок на публикации.",
  },
];

export const ALLOWED_SOURCE_HOSTS = [
  "medlineplus.gov",
  "www.msdmanuals.com",
  "www.nice.org.uk",
  "www.who.int",
  "pubmed.ncbi.nlm.nih.gov",
] as const;
