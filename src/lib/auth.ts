import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "rgl_session";
const SESSION_PAYLOAD = "admin-session-v1";

function getAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? "").trim();
}

export function isAuthRequired(): boolean {
  return getAdminPassword().length > 0;
}

function computeExpectedToken(password: string): string {
  return crypto.createHmac("sha256", password).update(SESSION_PAYLOAD).digest("hex");
}

export function verifyPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return true;

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const password = getAdminPassword();
  return computeExpectedToken(password);
}

export async function isAuthenticated(): Promise<boolean> {
  const password = getAdminPassword();
  if (!password) return true;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;

  const expected = computeExpectedToken(password);
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
