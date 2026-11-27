import { AlertTriangle, CalendarCheck, Check, Download, Phone, Siren, X } from "lucide-react";
import { LEVEL_LABEL } from "@/lib/format";
import type { Analysis } from "@/lib/types";
import { SourceCard, SourceLink } from "./source-link";

const LEVEL_ICON = { EMERGENCY: Siren, URGENT: AlertTriangle, PLANNED: CalendarCheck } as const;
const SCALE = ["PLANNED", "URGENT", "EMERGENCY"] as const;

type Props = { analysis: Analysis; onDownload?: () => void; headingLevel?: "h2" | "h3" };

export function AnalysisResult({ analysis, onDownload, headingLevel = "h2" }: Props) {
  const r = analysis.result;
  const Icon = LEVEL_ICON[r.riskLevel];
  const Heading = headingLevel;

  return (
    <div className="reveal">
      <div className={`risk risk--${r.riskLevel}`} role={r.riskLevel === "EMERGENCY" ? "alert" : undefined}>
        <span className="risk__icon"><Icon aria-hidden="true" /></span>
        <div>
          <Heading>{r.urgency}</Heading>
          <p>{r.summary}</p>
          <div className="scale" aria-hidden="true">
            {SCALE.map((level) => (
              <span key={level} data-level={level} data-on={level === r.riskLevel}><i />{LEVEL_LABEL[level]}</span>
            ))}
          </div>
          <div className="risk__meta">
            <span>Специалист: <b>{r.specialist}</b></span>
            <span>Зоны: <b>{r.selectedZoneLabels.join(", ")}</b></span>
            <span>Полнота данных: <b>{r.dataQuality}</b></span>
          </div>
          {r.riskLevel === "EMERGENCY" && (
            <a className="btn btn--primary call" href="tel:112"><Phone aria-hidden="true" />Позвонить 112</a>
          )}
        </div>
      </div>

      <p className="section-title">Почему уровень «{LEVEL_LABEL[r.riskLevel].toLowerCase()}»</p>
      <div className="basis">
        {r.basis.map((item) => (
          <div className="basis__item" key={item.ruleId} data-level={item.level}>
            <h3>
              {item.level !== "PLANNED" && <span className={`badge badge--${item.level}`}>{LEVEL_LABEL[item.level]}</span>}
              {item.finding}
            </h3>
            <p>{item.basis}</p>
            {item.sources.length > 0 && (
              <div className="src-links">
                {item.sources.map((source) => <SourceLink key={source.id} source={source} />)}
              </div>
            )}
          </div>
        ))}
      </div>

      {r.references.length > 0 && (
        <>
          <p className="section-title">Подробнее в источниках</p>
          <div className="refs">
            {r.references.map((source) => <SourceCard key={source.id} source={source} />)}
          </div>
        </>
      )}

      <div className="lists" style={{ marginTop: 28 }}>
        <div className="card card--flat">
          <h3 style={{ marginBottom: 14 }}>Что сделать</h3>
          <ul className="list list--do">
            {r.actions.map((action) => <li key={action}><Check aria-hidden="true" />{action}</li>)}
          </ul>
        </div>
        <div className="card card--flat">
          <h3 style={{ marginBottom: 14 }}>Чего избегать</h3>
          <ul className="list list--avoid">
            {r.avoid.map((item) => <li key={item}><X aria-hidden="true" />{item}</li>)}
          </ul>
        </div>
      </div>

      {r.insights.length > 0 && (
        <>
          <p className="section-title">Наблюдения по описанию</p>
          <ul className="list list--do">
            {[...r.insights, ...r.possibleFactors].map((text) => <li key={text}><Check aria-hidden="true" />{text}</li>)}
          </ul>
        </>
      )}

      <p className="disclaimer">{r.disclaimer}</p>

      {onDownload && (
        <button type="button" className="btn btn--secondary" style={{ marginTop: 16 }} onClick={onDownload}>
          <Download aria-hidden="true" />Скачать отчёт
        </button>
      )}
    </div>
  );
}
