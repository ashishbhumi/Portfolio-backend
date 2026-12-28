import type { NextFunction, Request, Response } from 'express';
import { ulid } from 'ulid';

export const REQUEST_ID_HEADER = 'x-request-id';

const SAFE_ID = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Gives every request an id (reuses a well-formed incoming x-request-id,
 * otherwise a new ULID). It appears in logs, the response header and the body.
 * Registered first in app.setup.ts, so every later layer can read req.id.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(REQUEST_ID_HEADER);
  const id = incoming && SAFE_ID.test(incoming) ? incoming : ulid();
  (req as Request & { id: string }).id = id;
  res.setHeader(REQUEST_ID_HEADER, id);
  next();
}
