export interface ShortLink {
  slug: string;
  url: string;
  title: string;
  clicks: number;
  createdAt: string;
  lastClickedAt: string | null;
}

export type StorageMode = "cloudflare-kv";
