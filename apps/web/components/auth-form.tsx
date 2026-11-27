"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, BookOpen, ShieldCheck, Stethoscope } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/api";
import { safeNext } from "@/lib/report";
import type { User } from "@/lib/types";
import { AppHeader } from "./app-header";

type Mode = "login" | "register";
type Errors = Partial<Record<"name" | "email" | "password", string>>;

function validate(mode: Mode, form: FormData): Errors {
  const errors: Errors = {};
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (mode === "register" && name.length < 2) errors.name = "Напишите имя — хотя бы 2 буквы";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Напишите email с символом @, например name@example.com";
  if (password.length < 8) errors.password = "Пароль должен быть не короче 8 символов";
  return errors;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = validate(mode, form);
    setErrors(found);
    setServerError("");
    const first = Object.keys(found)[0];
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setIsSending(true);
    try {
      await apiFetch<{ user: User }>(isRegister ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(isRegister ? "/assessment" : safeNext(next));
    } catch (error) {
      setServerError(errorMessage(error));
      setIsSending(false);
    }
  }

  const fieldProps = (name: keyof Errors) => ({
    id: name,
    name,
    className: "input",
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <>
      <AppHeader isLoading />
      <main id="main" className="auth">
        <div className="auth__form">
          <form ref={formRef} className="auth__box" onSubmit={handleSubmit} noValidate>
            <div>
              <p className="eyebrow">{isRegister ? "Регистрация" : "Вход"}</p>
              <h1>{isRegister ? "Создайте аккаунт" : "С возвращением"}</h1>
              <p className="muted" style={{ marginTop: 8 }}>
                {isRegister ? "История оценок и отчёты будут сохраняться в аккаунте." : "Войдите, чтобы продолжить оценку или открыть историю."}
              </p>
            </div>

            {serverError && (
              <div className="alert alert--error" role="alert"><AlertCircle aria-hidden="true" /><span>{serverError}</span></div>
            )}

            {isRegister && (
              <div className="field">
                <label htmlFor="name">Имя</label>
                <input {...fieldProps("name")} autoComplete="name" />
                {errors.name && <span id="name-error" className="field__error">{errors.name}</span>}
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input {...fieldProps("email")} type="email" autoComplete="email" inputMode="email" />
              {errors.email && <span id="email-error" className="field__error">{errors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="password">Пароль</label>
              <input {...fieldProps("password")} type="password" autoComplete={isRegister ? "new-password" : "current-password"} />
              {errors.password ? (
                <span id="password-error" className="field__error">{errors.password}</span>
              ) : (
                isRegister && <span className="field__hint">Не короче 8 символов</span>
              )}
            </div>

            <button className="btn btn--primary" type="submit" disabled={isSending} style={{ height: 48 }}>
              {isSending && <span className="spinner" aria-hidden="true" />}
              {isRegister ? "Создать аккаунт" : "Войти"}
            </button>
            <p className="muted" style={{ fontSize: 15 }}>
              {isRegister ? "Уже есть аккаунт? " : "Нет аккаунта? "}
              <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Войти" : "Зарегистрироваться"}</Link>
            </p>
          </form>
        </div>
        <aside className="auth__side" aria-label="О сервисе">
          <div className="auth__preview" role="img" aria-label="Пример результата: уровень «срочно» из-за одышки, со ссылками на MedlinePlus и MSD Manuals">
            <div className="risk risk--URGENT" style={{ padding: "16px 18px" }}>
              <span className="risk__icon"><Stethoscope aria-hidden="true" /></span>
              <div>
                <b style={{ fontWeight: 500 }}>Срочно — осмотр в течение 24 часов</b>
                <p style={{ fontSize: 14, marginTop: 4 }}>Терапевт / Пульмонолог</p>
              </div>
            </div>
            <div className="basis__item">
              <b style={{ fontWeight: 500 }}>В описании — одышка</b>
              <div className="src-links">
                <span className="src-link"><b>MedlinePlus</b><span>Breathing difficulty</span></span>
                <span className="src-link"><b>MSD Manuals</b><span>Shortness of Breath</span></span>
              </div>
            </div>
          </div>
          <h2>Оценка срочности, у которой видно основание</h2>
          <ul>
            <li><Stethoscope aria-hidden="true" />Уровень срочности и профиль врача по карте тела и описанию</li>
            <li><BookOpen aria-hidden="true" />Каждое правило ссылается на MedlinePlus, MSD Manuals или WHO</li>
            <li><ShieldCheck aria-hidden="true" />HBBA не ставит диагноз. При опасных симптомах звоните 103 или 112</li>
          </ul>
        </aside>
      </main>
    </>
  );
}
