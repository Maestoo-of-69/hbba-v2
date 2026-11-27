"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ExternalLink, Info, RotateCcw } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Delayed } from "@/components/delayed";
import { SourceLink } from "@/components/source-link";
import { useSession } from "@/hooks/use-session";
import { apiFetch, errorMessage } from "@/lib/api";
import { LEVEL_LABEL } from "@/lib/format";
import type { KnowledgeRule, Org } from "@/lib/types";

export default function SourcesPage() {
  const session = useSession("optional");
  const [data, setData] = useState<{ orgs: Org[]; rules: KnowledgeRule[] } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    apiFetch<{ orgs: Org[]; rules: KnowledgeRule[] }>("/knowledge")
      .then(setData)
      .catch((loadError) => setError(errorMessage(loadError)));
  }, []);

  useEffect(load, [load]);

  const citeCount = (org: string) => data?.rules.filter((rule) => rule.sources.some((source) => source.org === org)).length ?? 0;
  const groups = (["EMERGENCY", "URGENT"] as const).map((level) => ({ level, rules: data?.rules.filter((rule) => rule.level === level) ?? [] }));

  return (
    <>
      <AppHeader user={session.user} isLoading={session.status === "loading"} />
      <main id="main" className="container page">
        <div className="page-head">
          <div>
            <p className="eyebrow">Источники</p>
            <h1>На что опираются правила HBBA</h1>
            <p>Каждое правило триажа пересказывает своими словами конкретную страницу справочника. Ниже — организации и все правила со ссылками.</p>
          </div>
        </div>

        <div className="alert alert--info" style={{ marginBottom: 32 }}>
          <Info aria-hidden="true" />
          <span>
            <b>HBBA не связан с этими организациями</b> и не одобрен ими; ссылки даны для справки. Страницы источников — на английском. HBBA не ставит диагноз: решение принимает врач после осмотра.
          </span>
        </div>

        {error && (
          <div className="alert alert--error" role="alert" style={{ marginBottom: 24 }}>
            <AlertCircle aria-hidden="true" />
            <span style={{ flex: 1 }}>{error}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={load}><RotateCcw aria-hidden="true" />Повторить</button>
          </div>
        )}

        {!data && !error && (
          <Delayed>
            <div className="skeleton" role="status" aria-label="Загрузка"><i style={{ height: 140, borderRadius: 12 }} /><i style={{ height: 140, borderRadius: 12 }} /></div>
          </Delayed>
        )}

        {data && (
          <div className="reveal">
            <h2 style={{ marginBottom: 16 }}>Организации</h2>
            <div className="orgs">
              {data.orgs.map((org) => (
                <div className="org" key={org.name}>
                  <b>{org.name}</b>
                  <span className="org__count">{citeCount(org.name) ? `Правил со ссылкой: ${citeCount(org.name)}` : "Дополнительное чтение"}</span>
                  <small>{org.publisher}</small>
                  <p>{org.usedFor}</p>
                  <a href={org.url} target="_blank" rel="noopener noreferrer">Открыть сайт<ExternalLink aria-hidden="true" /><span className="sr-only">(в новой вкладке)</span></a>
                </div>
              ))}
            </div>

            {groups.map((group) => (
              <section key={group.level} aria-labelledby={`g-${group.level}`} style={{ marginTop: 48 }}>
                <h2 id={`g-${group.level}`} style={{ marginBottom: 6 }}>
                  {group.level === "EMERGENCY" ? "Правила уровня «экстренно»" : "Правила уровня «срочно»"}
                </h2>
                <p className="muted" style={{ marginBottom: 16 }}>
                  {group.level === "EMERGENCY" ? "Любое из них означает: вызвать скорую, не дожидаясь приёма." : "Любое из них означает: показаться врачу в течение суток."} Правил: {group.rules.length}.
                </p>
                <div className="rules">
                  {group.rules.map((rule) => (
                    <article className="rule" key={rule.id} data-level={rule.level}>
                      <div className="rule__top">
                        <span className={`badge badge--${rule.level}`}>{LEVEL_LABEL[rule.level]}</span>
                        <small>Срабатывает: {rule.trigger.toLowerCase()}</small>
                      </div>
                      <h3>{rule.finding}</h3>
                      <p>{rule.basis}</p>
                      <div className="src-links">{rule.sources.map((source) => <SourceLink key={source.id} source={source} />)}</div>
                    </article>
                  ))}
                </div>
              </section>
            ))}

            <p className="footer-note">
              Если ни одно правило не сработало, HBBA советует плановую консультацию и показывает обзорные страницы по выбранной зоне,
              в том числе клинические рекомендации NICE. PubMed используется как справочник по научным исследованиям и не служит основанием правил.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
