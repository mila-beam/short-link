export interface UtmParams {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
}

export interface ClickEvent {
  timestamp: string;
  referer: string;
  device: "Desktop" | "Mobile" | "Tablet" | "Bot" | "Khác";
  browser: string;
  os: string;
  country: string;
}

export interface ShortLink {
  slug: string;
  url: string;
  baseUrl?: string;
  utm?: UtmParams;
  title: string;
  clicks: number;
  createdAt: string;
  lastClickedAt: string | null;
  recentClicks?: ClickEvent[];
}

export type StorageMode = "cloudflare-kv";
