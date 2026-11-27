"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, ChevronDown, ClipboardList, Plus } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { AnalysisResult } from "@/components/analysis-result";
import { PageSkeleton } from "@/components/delayed";
import { useSession } from "@/hooks/use-session";
import { apiFetch, errorMessage } from "@/lib/api";
import { formatDate, LEVEL_LABEL } from "@/lib/format";
import { downloadReport } from "@/lib/report";
import type { Analysis, RiskLevel } from "@/lib/types";
import { zoneLabel } from "@/lib/zones";

export default function DashboardPage() {
  const session = useSession("user");
  const [analyses, setAnalyses] = useState<Analysis[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<RiskLevel | "ALL">("ALL");

  useEffect(() => {
    if (session.status !== "ready") return;
    apiFetch<{ analyses: Analysis[] }>("/analyses")
      .then(({ analyses: items }) => setAnalyses(items))
      .catch((error) => setLoadError(errorMessage(error)));
  }, [session.status]);

  const count = (level: RiskLevel) => analyses?.filter((item) => item.riskLevel === level).length ?? 0;
  const firstName = session.user?.name.split(" ")[0] ?? "";

  return (
    <>
      <AppHeader user={session.user} isLoading={session.status === "loading"} />
      <main id="main" className="container page">
        {session.status !== "ready" || (!analyses && !loadError) ? (
          <PageSkeleton />
        ) : (
          <>
            <div className="page-head">
              <div>
                <p className="eyebrow">История</p>
                <h1>Здравствуйте, {firstName}</h1>
                <p>Все ваши оценки с уровнем срочности. Откройте строку, чтобы увидеть объяснение и источники.</p>
              </div>
              <Link className="btn btn--primary" href="/assessment"><Plus aria-hidden="true" />Новая оценка</Link>
            </div>

            {loadError && (
              <div className="alert alert--error" role="alert"><AlertCircle aria-hidden="true" /><span>{loadError}</span></div>
            )}

            {analyses && analyses.length === 0 && (
              <div className="empty">
                <span className="empty__icon"><ClipboardList aria-hidden="true" /></span>
                <h2>Оценок пока нет</h2>
                <p>Отметьте зону на карте тела и опишите симптомы — результат с источниками сохранится здесь.</p>
                <Link className="btn btn--primary" href="/assessment">Начать первую оценку</Link>
              </div>
            )}

            {analyses && analyses.length > 0 && (
              <>
                <div className="stats">
                  <div className="stat"><span>Всего оценок</span><b>{analyses.length}</b></div>
                  <div className="stat" data-level="EMERGENCY"><span>Экстренно</span><b>{count("EMERGENCY")}</b></div>
                  <div className="stat" data-level="URGENT"><span>Срочно</span><b>{count("URGENT")}</b></div>
                  <div className="stat" data-level="PLANNED"><span>Планово</span><b>{count("PLANNED")}</b></div>
                </div>
                <div className="filters" role="group" aria-label="Фильтр по уровню">
                  {(["ALL", "EMERGENCY", "URGENT", "PLANNED"] as const).map((level) => (
                    <button key={level} type="button" className="chip" aria-pressed={filter === level} onClick={() => setFilter(level)}>
                      {level === "ALL" ? "Все" : LEVEL_LABEL[level]} <em>{level === "ALL" ? analyses.length : count(level)}</em>
                    </button>
                  ))}
                </div>
                <div className="history">
                  {analyses.filter((item) => filter === "ALL" || item.riskLevel === filter).map((item) => {
                    const isOpen = openId === item.id;
                    return (
                      <article className="hrow" key={item.id} data-open={isOpen}>
                        <button
                          type="button"
                          className="hrow__btn"
                          aria-expanded={isOpen}
                          aria-controls={`a-${item.id}`}
                          onClick={() => setOpenId(isOpen ? null : item.id)}
                        >
                          <span className={`badge badge--${item.riskLevel}`}>{LEVEL_LABEL[item.riskLevel]}</span>
                          <span className="hrow__main">
                            <b>{item.symptoms}</b>
                            <span>{item.zones.map(zoneLabel).join(", ")} · {item.specialist}</span>
                          </span>
                          <time className="hrow__date" dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                          <ChevronDown className="hrow__chev" aria-hidden="true" />
                        </button>
                        {isOpen && (
                          <div className="hrow__body" id={`a-${item.id}`}>
                            <AnalysisResult analysis={item} headingLevel="h3" onDownload={() => downloadReport(item)} />
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
