import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import type { Actor } from "./session.js";

export type AuthenticatedRequest = Request & { actor?: Actor };
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const asyncRoute =
  (
    handler: (
      request: AuthenticatedRequest,
      response: Response,
    ) => Promise<unknown>,
  ) =>
  (request: AuthenticatedRequest, response: Response, next: NextFunction) =>
    Promise.resolve(handler(request, response)).catch(next);

export const uuid = z.string().uuid();
