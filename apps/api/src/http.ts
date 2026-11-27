import type { NextFunction, Request, Response } from "express";

/** An error whose status and message are safe to show to the client. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** Passes rejections of async handlers to the error middleware (Express 5 also does this; kept explicit). */
export const asyncRoute =
  (handler: (request: Request, response: Response, next: NextFunction) => Promise<unknown>) =>
  (request: Request, response: Response, next: NextFunction) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
