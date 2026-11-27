import { AppHeader } from "@/components/app-header";

export default function NotFound() {
  return (
    <>
      <AppHeader />
      <main id="main" className="container page">
        <div className="empty">
          <h1>Страница не найдена</h1>
          <p>Возможно, ссылка устарела. Вернитесь на главную или начните новую оценку.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <a className="btn btn--primary" href="/assessment">Начать оценку</a>
            <a className="btn btn--secondary" href="/">На главную</a>
          </div>
        </div>
      </main>
    </>
  );
}
