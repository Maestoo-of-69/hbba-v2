export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

const NETWORK_MESSAGE = "Нет связи с сервером. Проверьте подключение и попробуйте ещё раз";

/** Same-origin call to the API through the Next.js rewrite (/api -> api:4100). */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "same-origin",
      headers: { ...(isFormData ? {} : { "Content-Type": "application/json" }), ...options.headers },
    });
  } catch {
    throw new ApiError(NETWORK_MESSAGE, 0);
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string; details?: unknown } | null;
    const fallback = response.status >= 500 ? "Сервер временно недоступен. Попробуйте через минуту" : "Не удалось выполнить запрос";
    throw new ApiError(payload?.message ?? fallback, response.status, payload?.details);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Что-то пошло не так. Попробуйте ещё раз";
}
