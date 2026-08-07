import { safeEqual } from "./auth";

/**
 * The Shortcut endpoints authenticate with a bearer token rather than the
 * session cookie. Accepts the standard Authorization header, and also a
 * `token` query param as a fallback for quick testing from a browser.
 */
export function isAuthorizedShortcut(request: Request): boolean {
  const expected = process.env.SHORTCUT_TOKEN;
  if (!expected) return false;

  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (bearer && safeEqual(bearer, expected)) return true;

  const param = new URL(request.url).searchParams.get("token");
  return param ? safeEqual(param, expected) : false;
}

export function unauthorized() {
  return Response.json({ ok: false, message: "Unauthorized" }, { status: 401 });
}
