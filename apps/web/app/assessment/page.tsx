"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, AlertTriangle, Check, FileText, Paperclip, RotateCcw, X } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { AnalysisResult } from "@/components/analysis-result";
import { BodyMap } from "@/components/body-map";
import { PageSkeleton } from "@/components/delayed";
import { useSession } from "@/hooks/use-session";
import { ApiError, apiFetch, errorMessage } from "@/lib/api";
import { downloadReport } from "@/lib/report";
import type { Analysis } from "@/lib/types";
import { RED_FLAGS, type ZoneId } from "@/lib/zones";

const MAX_FILE = 5 * 1024 * 1024;
type Attachment = { filename: string; text: string; truncated: boolean };
type Mismatch = { selected: string[]; mentioned: string[] };

export default function AssessmentPage() {
  const session = useSession("user");
  const [zones, setZones] = useState<ZoneId[]>([]);
  const [view, setView] = useState<"front" | "back">("front");
  const [symptoms, setSymptoms] = useState("");
  const [redFlags, setRedFlags] = useState<string[]>([]);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [fileError, setFileError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errors, setErrors] = useState<{ zones?: string; symptoms?: string }>({});
  const [serverError, setServerError] = useState("");
  const [mismatch, setMismatch] = useState<Mismatch | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleZone = (zone: ZoneId) =>
    setZones((current) => (current.includes(zone) ? current.filter((item) => item !== zone) : [...current, zone]));
  const toggleFlag = (flag: string) =>
    setRedFlags((current) => (current.includes(flag) ? current.filter((item) => item !== flag) : [...current, flag]));

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setFileError("");
    if (!file) return;
    if (file.size > MAX_FILE) {
      setFileError("Файл больше 5 МБ. Выберите файл поменьше");
      return;
    }
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      setAttachment(await apiFetch<Attachment>("/files/extract", { method: "POST", body }));
    } catch (error) {
      setFileError(errorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: typeof errors = {};
    if (zones.length === 0) found.zones = "Выберите хотя бы одну зону на карте тела";
    if (symptoms.trim().length < 10) found.symptoms = "Опишите симптомы подробнее — хотя бы 10 символов";
    setErrors(found);
    setServerError("");
    setMismatch(null);
    if (found.zones || found.symptoms) {
      document.getElementById(found.zones ? "zones-title" : "symptoms")?.focus();
      return;
    }
    setIsSending(true);
    try {
      const { analysis } = await apiFetch<{ analysis: Analysis }>("/analyses", {
        method: "POST",
        body: JSON.stringify({ zones, symptoms, redFlags, attachmentText: attachment?.text }),
      });
      setResult(analysis);
      requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        resultRef.current?.focus({ preventScroll: true });
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.details) setMismatch(error.details as Mismatch);
      else setServerError(errorMessage(error));
    } finally {
      setIsSending(false);
    }
  }

  function reset() {
    setResult(null);
    setZones([]);
    setSymptoms("");
    setRedFlags([]);
    setAttachment(null);
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <AppHeader user={session.user} isLoading={session.status === "loading"} />
      <main id="main" className="container page">
        {session.status !== "ready" ? (
          <PageSkeleton />
        ) : (
          <>
            <div className="page-head">
              <div>
                <p className="eyebrow">Новая оценка</p>
                <h1>Где и что беспокоит?</h1>
                <p>Отметьте зоны, опишите симптомы своими словами и отметьте красные флаги, если они есть. Результат появится ниже.</p>
              </div>
            </div>

            <ol className="steps" aria-label="Шаги оценки">
              {[
                { label: "Зоны на карте", done: zones.length > 0 },
                { label: "Описание и флаги", done: symptoms.trim().length >= 10 },
                { label: "Результат с источниками", done: Boolean(result) },
              ].map((step, index, all) => {
                const isCurrent = !step.done && all.slice(0, index).every((prev) => prev.done);
                const state = step.done ? "done" : isCurrent ? "current" : "todo";
                return (
                  <li key={step.label} data-state={state} aria-current={isCurrent ? "step" : undefined}>
                    <span className="steps__n">{step.done ? <Check aria-hidden="true" /> : index + 1}</span>
                    <span className="steps__label"><b>{step.label}</b>{step.done ? "Готово" : isCurrent ? "Сейчас" : "Дальше"}</span>
                  </li>
                );
              })}
            </ol>

            <div className="alert alert--warn" style={{ marginBottom: 24 }}>
              <AlertTriangle aria-hidden="true" />
              <span><b>Опасные симптомы — сразу 103 или 112.</b> Не ждите результата, если есть давящая боль в груди, внезапная слабость половины тела, нарушение речи или потеря сознания.</span>
            </div>

            <form className="grid-2" onSubmit={handleSubmit} noValidate>
              <section className="card" aria-labelledby="zones-title">
                <div className="card__head">
                  <div>
                    <h2 id="zones-title" tabIndex={-1}>Карта тела</h2>
                    <p>Нажмите на зону или выберите её из списка</p>
                  </div>
                </div>
                <BodyMap selected={zones} onToggle={toggleZone} view={view} onViewChange={setView} onClear={() => setZones([])} />
                {errors.zones && <p className="field__error" role="alert" style={{ marginTop: 12 }}>{errors.zones}</p>}
              </section>

              <section className="card stack" aria-labelledby="desc-title">
                <h2 id="desc-title">Описание</h2>
                <div className="field">
                  <div className="field__row">
                    <label htmlFor="symptoms">Что беспокоит</label>
                    <span className="field__hint" aria-live="polite">{symptoms.length} / 5000</span>
                  </div>
                  <textarea
                    id="symptoms"
                    className="textarea"
                    value={symptoms}
                    maxLength={5000}
                    onChange={(event) => setSymptoms(event.target.value)}
                    placeholder="Например: ноет колено после пробежки, второй день, усиливается на лестнице"
                    aria-invalid={errors.symptoms ? true : undefined}
                    aria-describedby={errors.symptoms ? "symptoms-error" : "symptoms-hint"}
                  />
                  {errors.symptoms ? (
                    <span id="symptoms-error" className="field__error">{errors.symptoms}</span>
                  ) : (
                    <span id="symptoms-hint" className="field__hint">Когда началось, какая боль, что усиливает. Отрицания учитываются: «одышки нет».</span>
                  )}
                </div>

                <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="field__label" style={{ marginBottom: 8 }}>Красные флаги</legend>
                  <div className="checks">
                    {RED_FLAGS.map((flag) => (
                      <label key={flag.id} className="check">
                        <input type="checkbox" checked={redFlags.includes(flag.id)} onChange={() => toggleFlag(flag.id)} />
                        <span>{flag.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="field">
                  <span className="field__label">Выписка или анализы (необязательно)</span>
                  <div className="drop">
                    <span className="drop__icon"><FileText aria-hidden="true" /></span>
                    <div className="drop__text">
                      {attachment ? (
                        <>
                          <b>{attachment.filename}</b>
                          <span>Текст извлечён{attachment.truncated ? ", первые 20 000 символов" : ""}</span>
                        </>
                      ) : (
                        <>
                          <b>PDF или TXT до 5 МБ</b>
                          <span>Текст учтётся при оценке срочности</span>
                        </>
                      )}
                    </div>
                    {attachment ? (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAttachment(null)}>
                        <X aria-hidden="true" />Убрать
                      </button>
                    ) : (
                      <button type="button" className="btn btn--secondary btn--sm" onClick={() => fileRef.current?.click()} disabled={isUploading}>
                        {isUploading ? <span className="spinner" aria-hidden="true" /> : <Paperclip aria-hidden="true" />}
                        {isUploading ? "Читаем файл" : "Выбрать файл"}
                      </button>
                    )}
                    <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={handleFile} />
                  </div>
                  {fileError && <span className="field__error" role="alert">{fileError}</span>}
                </div>

                {mismatch && (
                  <div className="alert alert--warn" role="alert">
                    <AlertTriangle aria-hidden="true" />
                    <span>
                      <b>Зона не совпадает с описанием.</b> Вы выбрали: {mismatch.selected.join(", ")}, а в тексте упомянуто: {mismatch.mentioned.join(", ")}. Добавьте нужную зону на карте или уточните описание.
                    </span>
                  </div>
                )}
                {serverError && (
                  <div className="alert alert--error" role="alert"><AlertCircle aria-hidden="true" /><span>{serverError}</span></div>
                )}

                <button type="submit" className="btn btn--primary" disabled={isSending} style={{ height: 48 }}>
                  {isSending && <span className="spinner" aria-hidden="true" />}
                  {isSending ? "Проверяем по правилам" : "Получить результат"}
                </button>
              </section>
            </form>

            {result && (
              <section ref={resultRef} tabIndex={-1} aria-label="Результат оценки" style={{ marginTop: 40, scrollMarginTop: 88, outline: "none" }}>
                <div className="page-head" style={{ marginBottom: 20 }}>
                  <h2>Результат</h2>
                  <button type="button" className="btn btn--secondary btn--sm" onClick={reset}><RotateCcw aria-hidden="true" />Новая оценка</button>
                </div>
                <AnalysisResult analysis={result} headingLevel="h3" onDownload={() => downloadReport(result)} />
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
