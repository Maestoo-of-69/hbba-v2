import { formatDate, LEVEL_LABEL } from "./format";
import type { Analysis } from "./types";

/** Plain-text report of one analysis, with every source link spelled out. */
export function buildReport(analysis: Analysis): string {
  const r = analysis.result;
  const lines = [
    "HBBA — отчёт первичного триажа",
    `Дата: ${formatDate(analysis.createdAt)}`,
    "",
    `Уровень: ${LEVEL_LABEL[r.riskLevel]} — ${r.urgency}`,
    `Специалист: ${r.specialist}`,
    `Зоны: ${r.selectedZoneLabels.join(", ")}`,
    r.redFlagLabels.length ? `Красные флаги: ${r.redFlagLabels.join("; ")}` : "Красные флаги: не отмечены",
    "",
    "Описание симптомов:",
    analysis.symptoms,
    "",
    "Почему такой уровень:",
    ...r.basis.flatMap((item) => [
      `- ${item.finding}`,
      `  ${item.basis}`,
      ...item.sources.map((source) => `  Источник: ${source.org} — ${source.title}: ${source.url}`),
    ]),
    "",
    "Что сделать:",
    ...r.actions.map((action) => `- ${action}`),
    "",
    "Чего избегать:",
    ...r.avoid.map((item) => `- ${item}`),
    "",
    "Подробнее в источниках:",
    ...r.references.map((source) => `- ${source.org} — ${source.title}: ${source.url}`),
    "",
    r.disclaimer,
  ];
  return lines.join("\n");
}

export function downloadReport(analysis: Analysis): void {
  const blob = new Blob([buildReport(analysis)], { type: "text/plain;charset=utf-8" });
  const stamp = analysis.createdAt.slice(0, 16).replace(/[-:T]/g, "");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `HBBA_report_${stamp}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Only same-site paths are allowed as a post-login destination (no open redirect). */
export function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}
