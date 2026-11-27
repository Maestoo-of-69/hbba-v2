"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("hbba2-theme", next);
  } catch {
    // private mode: the choice lasts until reload
  }
}

export function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2.5 21.5V12a9.5 9.5 0 0 1 19 0v9.5h-6V12a3.5 3.5 0 0 0-7 0v9.5z" />
    </svg>
  );
}

export function AppHeader({ user, isLoading = false }: { user?: User | null; isLoading?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLeaving, setIsLeaving] = useState(false);

  const links = user
    ? [
        { href: "/assessment", label: "Новая оценка" },
        { href: "/dashboard", label: "История" },
        { href: "/sources", label: "Источники" },
        ...(user.role === "ADMIN" ? [{ href: "/admin", label: "Админ-панель" }] : []),
      ]
    : [{ href: "/sources", label: "Источники" }];

  async function handleLogout() {
    setIsLeaving(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  return (
    <header className="topbar">
      <a className="skip" href="#main">К содержанию</a>
      <div className="container topbar__in">
        {/* Plain link: the landing page is a separate static page. */}
        <a className="brand" href="/"><BrandMark />HBBA</a>
        <nav className="topnav" aria-label="Разделы">
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="topbar__end">
          <button type="button" className="btn btn--ghost btn--icon theme-btn" onClick={toggleTheme} aria-label="Переключить светлую или тёмную тему">
            <Moon className="i-moon" aria-hidden="true" />
            <Sun className="i-sun" aria-hidden="true" />
          </button>
          {user ? (
            <>
              <div className="user-chip">
                <b>{user.name}</b>
                <span>{user.role === "ADMIN" ? "Администратор" : user.email}</span>
              </div>
              <button type="button" className="btn btn--secondary btn--sm" onClick={handleLogout} disabled={isLeaving}>
                {isLeaving ? <span className="spinner" aria-hidden="true" /> : <LogOut aria-hidden="true" />}
                Выйти
              </button>
            </>
          ) : isLoading ? null : (
            <>
              <Link className="btn btn--ghost btn--sm" href="/login">Войти</Link>
              <Link className="btn btn--primary btn--sm" href="/register">Начать оценку</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
