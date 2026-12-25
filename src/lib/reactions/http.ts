import 'server-only';
import type { HandlerResult } from './handlers';

const MAX_BODY_BYTES = 8192;

/** Marks a body that is not JSON or is too large. */
export const INVALID_BODY = Symbol('invalid body');

export async function readJsonBody(request: Request): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? '0');
  if (length > MAX_BODY_BYTES) return INVALID_BODY;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return INVALID_BODY;
  try {
    return JSON.parse(text);
  } catch {
    return INVALID_BODY;
  }
}

export function toResponse(result: HandlerResult): Response {
  return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}

export function errorResponse(status: 400 | 503): Response {
  return toResponse({ status, body: { error: status === 400 ? 'bad_request' : 'unavailable' } });
}
