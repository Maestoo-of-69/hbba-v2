"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { PageSkeleton } from "@/components/delayed";
import { useSession } from "@/hooks/use-session";
import { apiFetch, errorMessage } from "@/lib/api";
import { formatDate, LEVEL_LABEL } from "@/lib/format";
import type { RiskLevel, User } from "@/lib/types";

type Overview = {
  stats: { users: number; activeClients: number; blocked: number; analyses: number; byRisk: Partial<Record<RiskLevel, number>> };
  recent: { id: string; symptoms: string; specialist: string; riskLevel: RiskLevel; createdAt: string; user: { name: string; email: string } }[];
};
type AdminUser = User & { _count: { analyses: number } };
type AuditEntry = { id: string; action: string; metadata: { status?: string; email?: string } | null; createdAt: string; actor: { name: string; email: string } | null };

const LEVEL_COLOR: Record<RiskLevel, string> = { EMERGENCY: "var(--emergency)", URGENT: "var(--urgent)", PLANNED: "var(--planned)" };
const LEVELS: RiskLevel[] = ["EMERGENCY", "URGENT", "PLANNED"];

function auditText(entry: AuditEntry): string {
  const target = entry.metadata?.email ?? "пользователь";
  if (entry.action === "USER_STATUS_CHANGED") return `${entry.metadata?.status === "BLOCKED" ? "Заблокирован" : "Разблокирован"}: ${target}`;
  if (entry.action === "ADMIN_CREATED") return `Создан администратор: ${target}`;
  return entry.action;
}

export default function AdminPage() {
  const session = useSession("admin");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, u, a] = await Promise.all([
        apiFetch<Overview>("/admin/overview"),
        apiFetch<{ users: AdminUser[] }>("/admin/users"),
        apiFetch<{ entries: AuditEntry[] }>("/admin/audit"),
      ]);
      setOverview(o);
      setUsers(u.users);
      setAudit(a.entries);
    } catch (loadError) {
      setError(errorMessage(loadError));
    }
  }, []);

  useEffect(() => {
    if (session.status === "ready") void load();
  }, [session.status, load]);

  async function setStatus(user: AdminUser, status: "ACTIVE" | "BLOCKED") {
    if (status === "BLOCKED" && !window.confirm(`Заблокировать ${user.email}? Все его сессии будут завершены.`)) return;
    setBusyId(user.id);
    setError("");
    try {
      await apiFetch(`/admin/users/${user.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      await load();
    } catch (statusError) {
      setError(errorMessage(statusError));
    } finally {
      setBusyId(null);
    }
  }

  const total = overview?.stats.analyses ?? 0;

  return (
    <>
      <AppHeader user={session.user} isLoading={session.status === "loading"} />
      <main id="main" className="container page">
        {session.status !== "ready" || (!overview && !error) ? (
          <PageSkeleton />
        ) : (
          <>
            <div className="page-head">
              <div>
                <p className="eyebrow">Админ-панель</p>
                <h1>Обзор сервиса</h1>
                <p>Пользователи, оценки по уровням срочности и журнал действий администраторов.</p>
              </div>
            </div>

            {error && <div className="alert alert--error" role="alert" style={{ marginBottom: 24 }}><AlertCircle aria-hidden="true" /><span>{error}</span></div>}

            {overview && (
              <div className="stack" style={{ gap: 24 }}>
                <div className="stats">
                  <div className="stat"><span>Пользователи</span><b>{overview.stats.users}</b></div>
                  <div className="stat"><span>Активные клиенты</span><b>{overview.stats.activeClients}</b></div>
                  <div className="stat"><span>Заблокированы</span><b>{overview.stats.blocked}</b></div>
                  <div className="stat"><span>Оценки</span><b>{overview.stats.analyses}</b></div>
                </div>

                <section className="card" aria-labelledby="risk-h">
                  <div className="card__head"><h2 id="risk-h">Оценки по срочности</h2></div>
                  <div className="bar" role="img" aria-label={LEVELS.map((level) => `${LEVEL_LABEL[level]}: ${overview.stats.byRisk[level] ?? 0}`).join(", ")}>
                    {LEVELS.map((level) => (
                      <i key={level} style={{ width: total ? `${((overview.stats.byRisk[level] ?? 0) / total) * 100}%` : 0, background: LEVEL_COLOR[level] }} />
                    ))}
                  </div>
                  <div className="legend">
                    {LEVELS.map((level) => (
                      <span key={level}><i style={{ background: LEVEL_COLOR[level] }} />{LEVEL_LABEL[level]}: {overview.stats.byRisk[level] ?? 0}</span>
                    ))}
                  </div>
                </section>

                <section className="card" aria-labelledby="recent-h">
                  <div className="card__head"><h2 id="recent-h">Последние оценки</h2></div>
                  {overview.recent.length === 0 ? (
                    <p className="muted">Оценок пока нет.</p>
                  ) : (
                    <div className="table-wrap">
                      <table className="table">
                        <thead><tr><th>Пользователь</th><th>Жалоба</th><th>Уровень</th><th>Дата</th></tr></thead>
                        <tbody>
                          {overview.recent.map((item) => (
                            <tr key={item.id}>
                              <td>{item.user.name}<span className="cell-sub">{item.user.email}</span></td>
                              <td><div className="clip" title={item.symptoms}>{item.symptoms}</div><span className="cell-sub">{item.specialist}</span></td>
                              <td><span className={`badge badge--${item.riskLevel}`}>{LEVEL_LABEL[item.riskLevel]}</span></td>
                              <td style={{ whiteSpace: "nowrap" }}>{formatDate(item.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="card" aria-labelledby="users-h">
                  <div className="card__head"><h2 id="users-h">Пользователи</h2></div>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Имя</th><th>Роль</th><th>Оценки</th><th>Статус</th><th><span className="sr-only">Действие</span></th></tr></thead>
                      <tbody>
                        {users.map((user) => {
                          const isSelf = user.id === session.user?.id;
                          const isBlocked = user.status === "BLOCKED";
                          return (
                            <tr key={user.id}>
                              <td>{user.name}<span className="cell-sub">{user.email}</span></td>
                              <td>{user.role === "ADMIN" ? "Администратор" : "Клиент"}</td>
                              <td>{user._count.analyses}</td>
                              <td><span className={`badge badge--${isBlocked ? "EMERGENCY" : "PLANNED"}`}>{isBlocked ? "Заблокирован" : "Активен"}</span></td>
                              <td>
                                {!isSelf && (
                                  <button
                                    type="button"
                                    className={`btn btn--sm ${isBlocked ? "btn--secondary" : "btn--danger"}`}
                                    disabled={busyId === user.id}
                                    onClick={() => setStatus(user, isBlocked ? "ACTIVE" : "BLOCKED")}
                                  >
                                    {busyId === user.id && <span className="spinner" aria-hidden="true" />}
                                    {isBlocked ? "Разблокировать" : "Заблокировать"}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="card" aria-labelledby="audit-h">
                  <div className="card__head"><h2 id="audit-h">Журнал аудита</h2></div>
                  {audit.length === 0 ? (
                    <p className="muted">Записей пока нет.</p>
                  ) : (
                    <ul className="audit">
                      {audit.map((entry) => (
                        <li key={entry.id}>
                          <span>{auditText(entry)}<span className="cell-sub">{entry.actor ? `Кто: ${entry.actor.name}` : "Система"}</span></span>
                          <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
