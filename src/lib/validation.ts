import type { UtmParams } from "./types";

const RESERVED_SLUGS = new Set([
  "api",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "admin",
  "login",
  "not-found",
]);

const SLUG_REGEX = /^[a-z0-9][a-z0-9-_]{0,48}[a-z0-9]$/;
const RANDOM_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function normalizeUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Vui lòng nhập đường dẫn (URL) cần rút gọn." };
  }

  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, error: "Đường dẫn không hợp lệ. Vui lòng kiểm tra lại." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Chỉ hỗ trợ đường dẫn http:// hoặc https://." };
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    // Allow localhost for local testing
    if (parsed.hostname !== "localhost") {
      return { ok: false, error: "Tên miền của đường dẫn không hợp lệ." };
    }
  }

  return { ok: true, url: parsed.toString() };
}

export function normalizeSlug(raw: string): { ok: true; slug: string } | { ok: false; error: string } {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) {
    return { ok: false, error: "Đuôi link không được để trống." };
  }

  if (cleaned.length < 2 || cleaned.length > 50) {
    return { ok: false, error: "Đuôi link phải từ 2 đến 50 ký tự." };
  }

  if (!SLUG_REGEX.test(cleaned)) {
    return {
      ok: false,
      error: "Đuôi link chỉ được chứa chữ thường (a-z), số (0-9), dấu gạch ngang (-) hoặc gạch dưới (_), và không bắt đầu/kết thúc bằng dấu gạch.",
    };
  }

  if (RESERVED_SLUGS.has(cleaned)) {
    return { ok: false, error: `Đuôi "${cleaned}" là đường dẫn hệ thống, vui lòng chọn tên khác.` };
  }

  return { ok: true, slug: cleaned };
}

export function generateSlug(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * RANDOM_ALPHABET.length);
    out += RANDOM_ALPHABET[idx];
  }
  return out;
}

const UTM_KEYS: Array<[keyof UtmParams, string]> = [
  ["source", "utm_source"],
  ["medium", "utm_medium"],
  ["campaign", "utm_campaign"],
  ["term", "utm_term"],
  ["content", "utm_content"],
];

export function cleanUtm(raw?: Partial<UtmParams>): UtmParams | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const cleaned: UtmParams = {};
  for (const [field] of UTM_KEYS) {
    const val = raw[field];
    if (typeof val === "string") {
      const trimmed = val.trim().slice(0, 100);
      if (trimmed) {
        cleaned[field] = trimmed;
      }
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function buildUrlWithUtm(baseUrl: string, utm?: UtmParams): string {
  try {
    const parsed = new URL(baseUrl);
    for (const [, queryKey] of UTM_KEYS) {
      parsed.searchParams.delete(queryKey);
    }
    const cleaned = cleanUtm(utm);
    if (cleaned) {
      for (const [field, queryKey] of UTM_KEYS) {
        const val = cleaned[field];
        if (val) {
          parsed.searchParams.set(queryKey, val);
        }
      }
    }
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

export function stripUtmFromUrl(rawUrl: string): { baseUrl: string; utm?: UtmParams } {
  try {
    const parsed = new URL(rawUrl);
    const extracted: UtmParams = {};
    for (const [field, queryKey] of UTM_KEYS) {
      const val = parsed.searchParams.get(queryKey);
      if (val && val.trim()) {
        extracted[field] = val.trim().slice(0, 100);
      }
      parsed.searchParams.delete(queryKey);
    }
    const utm = cleanUtm(extracted);
    return { baseUrl: parsed.toString(), utm };
  } catch {
    return { baseUrl: rawUrl };
  }
}
