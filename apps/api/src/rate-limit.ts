import type { NextFunction, Request, Response } from "express";

// Small fixed-window rate limiter kept in process memory.
// Limits reset when the API restarts and are NOT shared between several API
// instances; for a multi-instance deployment use a shared store (e.g. Redis).

type RateLimitOptions = {
  windowMs: number;
  max: number;
  key: (request: Request) => string;
  message: string;
};

type Window = { count: number; resetAt: number };

export function createRateLimiter({ windowMs, max, key, message }: RateLimitOptions) {
  const windows = new Map<string, Window>();

  // Drop expired windows so the map cannot grow forever. unref() lets the
  // process exit even though this timer is still scheduled.
  setInterval(() => {
    const now = Date.now();
    for (const [entryKey, entry] of windows) {
      if (entry.resetAt <= now) windows.delete(entryKey);
    }
  }, Math.min(windowMs, 60_000)).unref();

  return (request: Request, response: Response, next: NextFunction) => {
    const now = Date.now();
    const entryKey = key(request);
    let entry = windows.get(entryKey);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      windows.set(entryKey, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      response.setHeader("Retry-After", String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      return response.status(429).json({ message });
    }
    next();
  };
}

// Reads body.email without trusting its shape (body may be undefined or not an object).
export function emailFromBody(request: Request): string {
  const body: unknown = request.body;
  if (typeof body === "object" && body !== null && "email" in body && typeof body.email === "string") {
    return body.email.trim().toLowerCase().slice(0, 254);
  }
  return "";
}
