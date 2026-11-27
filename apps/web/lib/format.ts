import type { RiskLevel } from "./types";

export const LEVEL_LABEL: Record<RiskLevel, string> = {
  EMERGENCY: "Экстренно",
  URGENT: "Срочно",
  PLANNED: "Планово",
};

const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function formatDate(value: string): string {
  return dateFormat.format(new Date(value));
}
