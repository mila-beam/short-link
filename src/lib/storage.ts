import fs from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";
import { generateSlug, normalizeSlug, normalizeUrl } from "./validation";

export interface ShortLink {
  slug: string;
  url: string;
  title: string;
  clicks: number;
  createdAt: string;
  lastClickedAt: string | null;
}

export type StorageMode = "upstash-redis" | "local-json" | "memory-warning";

const REDIS_HASH_KEY = "shortlinks:map";
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "links.json");

// Fallback in-memory store if running on Vercel without Redis configured
const globalForMemory = globalThis as unknown as {
  __rglMemoryLinks?: Map<string, ShortLink>;
};
if (!globalForMemory.__rglMemoryLinks) {
  globalForMemory.__rglMemoryLinks = new Map<string, ShortLink>();
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    return new Redis({ url, token });
  }
  return null;
}

export function getStorageMode(): StorageMode {
  if (getRedisClient()) {
    return "upstash-redis";
  }
  if (process.env.VERCEL === "1") {
    return "memory-warning";
  }
  return "local-json";
}

async function readLocalLinks(): Promise<ShortLink[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShortLink[]) : [];
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

async function writeLocalLinks(links: ShortLink[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(links, null, 2), "utf8");
}

function parseRedisValue(val: unknown): ShortLink | null {
  if (!val) return null;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as ShortLink;
    } catch {
      return null;
    }
  }
  if (typeof val === "object") {
    return val as ShortLink;
  }
  return null;
}

export async function listLinks(): Promise<ShortLink[]> {
  const mode = getStorageMode();
  let links: ShortLink[] = [];

  if (mode === "upstash-redis") {
    const redis = getRedisClient()!;
    const rawMap = await redis.hgetall<Record<string, unknown>>(REDIS_HASH_KEY);
    if (rawMap) {
      links = Object.values(rawMap)
        .map(parseRedisValue)
        .filter((item): item is ShortLink => item !== null);
    }
  } else if (mode === "memory-warning") {
    links = Array.from(globalForMemory.__rglMemoryLinks!.values());
  } else {
    links = await readLocalLinks();
  }

  return links.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getLink(slug: string): Promise<ShortLink | null> {
  const cleaned = slug.trim().toLowerCase();
  if (!cleaned) return null;

  const mode = getStorageMode();
  if (mode === "upstash-redis") {
    const redis = getRedisClient()!;
    const raw = await redis.hget(REDIS_HASH_KEY, cleaned);
    return parseRedisValue(raw);
  }
  if (mode === "memory-warning") {
    return globalForMemory.__rglMemoryLinks!.get(cleaned) ?? null;
  }

  const links = await readLocalLinks();
  return links.find((l) => l.slug === cleaned) ?? null;
}

async function saveLink(link: ShortLink): Promise<void> {
  const mode = getStorageMode();
  if (mode === "upstash-redis") {
    const redis = getRedisClient()!;
    await redis.hset(REDIS_HASH_KEY, { [link.slug]: JSON.stringify(link) });
    return;
  }
  if (mode === "memory-warning") {
    globalForMemory.__rglMemoryLinks!.set(link.slug, link);
    return;
  }

  const links = await readLocalLinks();
  const idx = links.findIndex((l) => l.slug === link.slug);
  if (idx >= 0) {
    links[idx] = link;
  } else {
    links.push(link);
  }
  await writeLocalLinks(links);
}

export async function createLink(input: {
  url: string;
  slug?: string;
  title?: string;
}): Promise<{ ok: true; link: ShortLink } | { ok: false; status: number; error: string }> {
  const urlCheck = normalizeUrl(input.url);
  if (!urlCheck.ok) {
    return { ok: false, status: 400, error: urlCheck.error };
  }

  let finalSlug = "";
  if (input.slug && input.slug.trim() !== "") {
    const slugCheck = normalizeSlug(input.slug);
    if (!slugCheck.ok) {
      return { ok: false, status: 400, error: slugCheck.error };
    }
    const existing = await getLink(slugCheck.slug);
    if (existing) {
      return {
        ok: false,
        status: 409,
        error: `Đuôi "/${slugCheck.slug}" đã tồn tại. Vui lòng chọn tên khác.`,
      };
    }
    finalSlug = slugCheck.slug;
  } else {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = generateSlug(6);
      const existing = await getLink(candidate);
      if (!existing) {
        finalSlug = candidate;
        break;
      }
    }
    if (!finalSlug) {
      return { ok: false, status: 500, error: "Không thể tạo mã ngẫu nhiên, vui lòng thử lại." };
    }
  }

  const cleanTitle = (input.title ?? "").trim().slice(0, 120);
  const newLink: ShortLink = {
    slug: finalSlug,
    url: urlCheck.url,
    title: cleanTitle,
    clicks: 0,
    createdAt: new Date().toISOString(),
    lastClickedAt: null,
  };

  await saveLink(newLink);
  return { ok: true, link: newLink };
}

export async function updateLink(
  slug: string,
  input: { url?: string; title?: string }
): Promise<{ ok: true; link: ShortLink } | { ok: false; status: number; error: string }> {
  const cleanedSlug = slug.trim().toLowerCase();
  const existing = await getLink(cleanedSlug);
  if (!existing) {
    return { ok: false, status: 404, error: "Không tìm thấy liên kết này." };
  }

  let nextUrl = existing.url;
  if (input.url !== undefined) {
    const urlCheck = normalizeUrl(input.url);
    if (!urlCheck.ok) {
      return { ok: false, status: 400, error: urlCheck.error };
    }
    nextUrl = urlCheck.url;
  }

  const nextTitle =
    input.title !== undefined ? input.title.trim().slice(0, 120) : existing.title;

  const updated: ShortLink = {
    ...existing,
    url: nextUrl,
    title: nextTitle,
  };

  await saveLink(updated);
  return { ok: true, link: updated };
}

export async function deleteLink(slug: string): Promise<boolean> {
  const cleaned = slug.trim().toLowerCase();
  const mode = getStorageMode();

  if (mode === "upstash-redis") {
    const redis = getRedisClient()!;
    const removed = await redis.hdel(REDIS_HASH_KEY, cleaned);
    return removed > 0;
  }
  if (mode === "memory-warning") {
    return globalForMemory.__rglMemoryLinks!.delete(cleaned);
  }

  const links = await readLocalLinks();
  const next = links.filter((l) => l.slug !== cleaned);
  if (next.length === links.length) {
    return false;
  }
  await writeLocalLinks(next);
  return true;
}

export async function incrementClicks(slug: string): Promise<void> {
  const cleaned = slug.trim().toLowerCase();
  const existing = await getLink(cleaned);
  if (!existing) return;

  const updated: ShortLink = {
    ...existing,
    clicks: existing.clicks + 1,
    lastClickedAt: new Date().toISOString(),
  };
  await saveLink(updated);
}
