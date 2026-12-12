import type { ClickEvent, ShortLink, UtmParams } from "./lib/types";
import {
  buildUrlWithUtm,
  cleanUtm,
  generateSlug,
  normalizeSlug,
  normalizeUrl,
  stripUtmFromUrl,
} from "./lib/validation";

export interface Env {
  ASSETS: Fetcher;
  LINKS_KV: KVNamespace;
  ADMIN_PASSWORD?: string;
}

const KV_PREFIX = "link:";
const SESSION_COOKIE_NAME = "rgl_session";
const SESSION_PAYLOAD = "admin-session-v1";

function jsonResponse(data: unknown, status = 200, headers?: HeadersInit): Response {
  const h = new Headers(headers);
  h.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { status, headers: h });
}

function getAdminPassword(env: Env): string {
  return (env.ADMIN_PASSWORD ?? "").trim();
}

async function computeHmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  const password = getAdminPassword(env);
  if (!password) return true;

  const token = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (!token) return false;

  const expected = await computeHmacHex(password, SESSION_PAYLOAD);
  return timingSafeEqualStr(token, expected);
}

async function listAllLinks(kv: KVNamespace): Promise<ShortLink[]> {
  const items: ShortLink[] = [];
  let cursor: string | undefined;

  do {
    const page = await kv.list({ prefix: KV_PREFIX, cursor });
    const batch = await Promise.all(
      page.keys.map((k) => kv.get<ShortLink>(k.name, "json"))
    );
    for (const item of batch) {
      if (item && item.slug && item.url) {
        items.push(item);
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

async function getLinkBySlug(kv: KVNamespace, slug: string): Promise<ShortLink | null> {
  const cleaned = slug.trim().toLowerCase();
  if (!cleaned) return null;
  return kv.get<ShortLink>(`${KV_PREFIX}${cleaned}`, "json");
}

function parseUserAgent(uaRaw: string | null): {
  device: ClickEvent["device"];
  browser: string;
  os: string;
} {
  const ua = uaRaw || "";
  if (!ua) {
    return { device: "Khác", browser: "Không rõ", os: "Không rõ" };
  }

  const lower = ua.toLowerCase();
  if (/bot|crawler|spider|slurp|facebookexternalhit|zalo|telegrambot|whatsapp/i.test(lower)) {
    return { device: "Bot", browser: "Bot / Preview", os: "Hệ thống" };
  }

  let os = "Khác";
  if (/iphone|ipad|ipod/.test(lower)) os = "iOS";
  else if (/android/.test(lower)) os = "Android";
  else if (/windows/.test(lower)) os = "Windows";
  else if (/mac os x|macintosh/.test(lower)) os = "macOS";
  else if (/linux/.test(lower)) os = "Linux";

  let device: ClickEvent["device"] = "Desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/.test(lower)) {
    device = "Tablet";
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(lower)) {
    device = "Mobile";
  }

  let browser = "Khác";
  if (/coc_coc_browser/.test(lower)) browser = "Cốc Cốc";
  else if (/edg\//.test(lower)) browser = "Edge";
  else if (/opr\/|opera/.test(lower)) browser = "Opera";
  else if (/chrome|crios/.test(lower)) browser = "Chrome";
  else if (/firefox|fxios/.test(lower)) browser = "Firefox";
  else if (/safari/.test(lower)) browser = "Safari";

  return { device, browser, os };
}

function extractRefererHost(referer: string | null): string {
  if (!referer || !referer.trim()) return "Trực tiếp";
  try {
    return new URL(referer).hostname || "Trực tiếp";
  } catch {
    return referer.slice(0, 60);
  }
}

function renderNotFoundHtml(slug: string): string {
  const safeSlug = slug.replace(/[<>&"']/g, "");
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Không tìm thấy liên kết — Rút Gọn Link</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #FAF9F6;
      color: #1C1917;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #FFFFFF;
      border: 1px solid #E7E5E4;
      border-radius: 16px;
      padding: 32px;
      text-align: center;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .badge {
      width: 48px;
      height: 48px;
      margin: 0 auto 16px;
      border-radius: 999px;
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      color: #B45309;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
    }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 14px; color: #57534E; margin: 0 0 24px; line-height: 1.5; }
    code { font-family: monospace; color: #1C1917; font-weight: 600; }
    a {
      display: inline-block;
      background: #0F766E;
      color: #fff;
      text-decoration: none;
      padding: 10px 18px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 500;
    }
    a:hover { background: #115E59; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">!</div>
    <h1>Không tìm thấy liên kết này</h1>
    <p>Đuôi link <code>/${safeSlug}</code> không tồn tại hoặc đã bị xóa.</p>
    <a href="/">Về trang quản lý</a>
  </div>
</body>
</html>`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    // Static assets & root UI
    if (
      pathname === "/" ||
      pathname === "/index.html" ||
      pathname === "/favicon.ico" ||
      pathname.startsWith("/assets/")
    ) {
      return env.ASSETS.fetch(request);
    }

    // Auth status
    if (pathname === "/api/auth/status" && method === "GET") {
      const password = getAdminPassword(env);
      const authRequired = password.length > 0;
      const authenticated = await isAuthenticated(request, env);
      return jsonResponse({
        authRequired,
        authenticated,
        storageMode: "cloudflare-kv",
      });
    }

    // Auth login
    if (pathname === "/api/auth/login" && method === "POST") {
      const expected = getAdminPassword(env);
      if (!expected) {
        return jsonResponse({ ok: true });
      }

      let body: { password?: string };
      try {
        body = (await request.json()) as { password?: string };
      } catch {
        return jsonResponse({ error: "Dữ liệu không hợp lệ." }, 400);
      }

      const candidate = typeof body.password === "string" ? body.password : "";
      if (!timingSafeEqualStr(candidate, expected)) {
        return jsonResponse({ error: "Mật khẩu không đúng." }, 401);
      }

      const token = await computeHmacHex(expected, SESSION_PAYLOAD);
      const isSecure = url.protocol === "https:";
      const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}${isSecure ? "; Secure" : ""}`;
      return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
    }

    // Auth logout
    if (pathname === "/api/auth/logout" && method === "POST") {
      const cookie = `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
      return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
    }

    // List or create links
    if (pathname === "/api/links") {
      if (!(await isAuthenticated(request, env))) {
        return jsonResponse({ error: "Chưa đăng nhập." }, 401);
      }

      if (method === "GET") {
        const links = await listAllLinks(env.LINKS_KV);
        return jsonResponse({ links, storageMode: "cloudflare-kv" });
      }

      if (method === "POST") {
        let body: {
          url?: string;
          slug?: string;
          title?: string;
          utm?: Partial<UtmParams>;
        };
        try {
          body = (await request.json()) as {
            url?: string;
            slug?: string;
            title?: string;
            utm?: Partial<UtmParams>;
          };
        } catch {
          return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
        }

        const urlCheck = normalizeUrl(typeof body.url === "string" ? body.url : "");
        if (!urlCheck.ok) {
          return jsonResponse({ error: urlCheck.error }, 400);
        }

        const stripped = stripUtmFromUrl(urlCheck.url);
        const explicitUtm = cleanUtm(body.utm);
        const mergedUtm = cleanUtm({ ...(stripped.utm ?? {}), ...(explicitUtm ?? {}) });
        const finalUrl = buildUrlWithUtm(stripped.baseUrl, mergedUtm);

        let finalSlug = "";
        const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
        if (rawSlug !== "") {
          const slugCheck = normalizeSlug(rawSlug);
          if (!slugCheck.ok) {
            return jsonResponse({ error: slugCheck.error }, 400);
          }
          const existing = await getLinkBySlug(env.LINKS_KV, slugCheck.slug);
          if (existing) {
            return jsonResponse(
              { error: `Đuôi "/${slugCheck.slug}" đã tồn tại. Vui lòng chọn tên khác.` },
              409
            );
          }
          finalSlug = slugCheck.slug;
        } else {
          for (let attempt = 0; attempt < 10; attempt++) {
            const candidate = generateSlug(6);
            const existing = await getLinkBySlug(env.LINKS_KV, candidate);
            if (!existing) {
              finalSlug = candidate;
              break;
            }
          }
          if (!finalSlug) {
            return jsonResponse(
              { error: "Không thể tạo mã ngẫu nhiên, vui lòng thử lại." },
              500
            );
          }
        }

        const cleanTitle = (typeof body.title === "string" ? body.title : "")
          .trim()
          .slice(0, 120);

        const newLink: ShortLink = {
          slug: finalSlug,
          url: finalUrl,
          baseUrl: stripped.baseUrl,
          ...(mergedUtm ? { utm: mergedUtm } : {}),
          title: cleanTitle,
          clicks: 0,
          createdAt: new Date().toISOString(),
          lastClickedAt: null,
          recentClicks: [],
        };

        await env.LINKS_KV.put(`${KV_PREFIX}${finalSlug}`, JSON.stringify(newLink));
        return jsonResponse({ link: newLink }, 201);
      }

      return jsonResponse({ error: "Phương thức không được hỗ trợ." }, 405);
    }

    // Update or delete a link: /api/links/:slug
    if (pathname.startsWith("/api/links/")) {
      if (!(await isAuthenticated(request, env))) {
        return jsonResponse({ error: "Chưa đăng nhập." }, 401);
      }

      const rawSlug = decodeURIComponent(pathname.slice("/api/links/".length)).replace(/\/+$/, "");
      const cleanedSlug = rawSlug.trim().toLowerCase();
      if (!cleanedSlug) {
        return jsonResponse({ error: "Thiếu đuôi liên kết." }, 400);
      }

      if (method === "GET") {
        const existing = await getLinkBySlug(env.LINKS_KV, cleanedSlug);
        if (!existing) {
          return jsonResponse({ error: "Không tìm thấy liên kết này." }, 404);
        }
        return jsonResponse({ link: existing });
      }

      if (method === "PATCH") {
        const existing = await getLinkBySlug(env.LINKS_KV, cleanedSlug);
        if (!existing) {
          return jsonResponse({ error: "Không tìm thấy liên kết này." }, 404);
        }

        let body: { url?: string; title?: string; utm?: Partial<UtmParams> };
        try {
          body = (await request.json()) as {
            url?: string;
            title?: string;
            utm?: Partial<UtmParams>;
          };
        } catch {
          return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
        }

        let nextBaseUrl = existing.baseUrl || stripUtmFromUrl(existing.url).baseUrl;
        let nextUtm = existing.utm;

        if (typeof body.url === "string") {
          const urlCheck = normalizeUrl(body.url);
          if (!urlCheck.ok) {
            return jsonResponse({ error: urlCheck.error }, 400);
          }
          const stripped = stripUtmFromUrl(urlCheck.url);
          nextBaseUrl = stripped.baseUrl;
          if (body.utm === undefined && stripped.utm) {
            nextUtm = stripped.utm;
          }
        }

        if (body.utm !== undefined) {
          nextUtm = cleanUtm(body.utm);
        }

        const nextUrl = buildUrlWithUtm(nextBaseUrl, nextUtm);
        const nextTitle =
          typeof body.title === "string"
            ? body.title.trim().slice(0, 120)
            : existing.title;

        const updated: ShortLink = {
          ...existing,
          url: nextUrl,
          baseUrl: nextBaseUrl,
          utm: nextUtm,
          title: nextTitle,
        };

        await env.LINKS_KV.put(`${KV_PREFIX}${cleanedSlug}`, JSON.stringify(updated));
        return jsonResponse({ link: updated });
      }

      if (method === "DELETE") {
        const existing = await getLinkBySlug(env.LINKS_KV, cleanedSlug);
        if (!existing) {
          return jsonResponse({ error: "Không tìm thấy liên kết này." }, 404);
        }
        await env.LINKS_KV.delete(`${KV_PREFIX}${cleanedSlug}`);
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: "Phương thức không được hỗ trợ." }, 405);
    }

    if (pathname.startsWith("/api/")) {
      return jsonResponse({ error: "Không tìm thấy API." }, 404);
    }

    // Public short-link redirect: GET /:slug
    if (method === "GET" || method === "HEAD") {
      const slug = decodeURIComponent(pathname.slice(1)).replace(/\/+$/, "");
      if (slug && !slug.includes("/")) {
        const link = await getLinkBySlug(env.LINKS_KV, slug);
        if (link) {
          if (method === "GET") {
            const nowIso = new Date().toISOString();
            const uaInfo = parseUserAgent(request.headers.get("User-Agent"));
            const cfCountry =
              (request as Request & { cf?: { country?: string } }).cf?.country || "Không rõ";
            const event: ClickEvent = {
              timestamp: nowIso,
              referer: extractRefererHost(request.headers.get("Referer")),
              device: uaInfo.device,
              browser: uaInfo.browser,
              os: uaInfo.os,
              country: cfCountry,
            };
            const prevClicks = Array.isArray(link.recentClicks) ? link.recentClicks : [];
            const updated: ShortLink = {
              ...link,
              clicks: link.clicks + 1,
              lastClickedAt: nowIso,
              recentClicks: [event, ...prevClicks].slice(0, 50),
            };
            await env.LINKS_KV.put(`${KV_PREFIX}${link.slug}`, JSON.stringify(updated));
          }
          return Response.redirect(link.url, 307);
        }
      }

      return new Response(renderNotFoundHtml(slug || ""), {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Method Not Allowed", { status: 405 });
  },
};
