import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  MonitorSmartphone,
  Pencil,
  QrCode,
  RefreshCw,
  Tag,
  X,
} from "lucide-react";
import type { ClickEvent, ShortLink, UtmParams } from "@/lib/types";

interface LinkDetailModalProps {
  link: ShortLink;
  origin: string;
  onClose: () => void;
  onRefresh: (updated: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
  onEdit: (link: ShortLink) => void;
}

const UTM_LABELS: Array<{ key: keyof UtmParams; label: string; param: string }> = [
  { key: "source", label: "Nguồn (Source)", param: "utm_source" },
  { key: "medium", label: "Kênh (Medium)", param: "utm_medium" },
  { key: "campaign", label: "Chiến dịch (Campaign)", param: "utm_campaign" },
  { key: "term", label: "Từ khóa (Term)", param: "utm_term" },
  { key: "content", label: "Nội dung (Content)", param: "utm_content" },
];

function formatDateTime(iso: string | null): string {
  if (!iso) return "Chưa có";
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function summarizeTop(events: ClickEvent[], picker: (e: ClickEvent) => string): string {
  if (events.length === 0) return "Chưa có";
  const counts = new Map<string, number>();
  for (const ev of events) {
    const val = picker(ev) || "Không rõ";
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  let topKey = "Chưa có";
  let topCount = 0;
  for (const [k, v] of counts.entries()) {
    if (v > topCount) {
      topKey = k;
      topCount = v;
    }
  }
  return `${topKey} (${topCount})`;
}

function buildBreakdown(events: ClickEvent[], picker: (e: ClickEvent) => string) {
  const counts = new Map<string, number>();
  for (const ev of events) {
    const val = picker(ev) || "Không rõ";
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  const total = events.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
}

export function LinkDetailModal({
  link,
  origin,
  onClose,
  onRefresh,
  onOpenQr,
  onEdit,
}: LinkDetailModalProps) {
  const [copiedType, setCopiedType] = useState<"short" | "dest" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const shortUrl = `${origin}/${link.slug}`;
  const events = Array.isArray(link.recentClicks) ? link.recentClicks : [];
  const utmEntries = UTM_LABELS.filter((item) => Boolean(link.utm?.[item.key]));
  const deviceStats = buildBreakdown(events, (e) => e.device);
  const refererStats = buildBreakdown(events, (e) => e.referer);

  const handleCopy = async (text: string, type: "short" | "dest") => {
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1800);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/links/${encodeURIComponent(link.slug)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { link?: ShortLink };
        if (data.link) {
          onRefresh(data.link);
        }
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#E7E5E4] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E7E5E4] flex items-start justify-between gap-3 bg-[#FAF9F6]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={`/${link.slug}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-base font-bold text-[#0F766E] hover:underline inline-flex items-center gap-1.5"
              >
                {shortUrl.replace(/^https?:\/\//, "")}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {link.title ? (
                <span className="rounded-md bg-white border border-[#E7E5E4] px-2 py-0.5 text-xs font-medium text-[#44403C]">
                  {link.title}
                </span>
              ) : null}
            </div>
            <p className="text-[11px] text-[#78716C] mt-1">
              Tạo lúc {formatDateTime(link.createdAt)} • Lần bấm gần nhất: {formatDateTime(link.lastClickedAt)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#57534E] hover:bg-[#F5F5F4] hover:text-[#1C1917] cursor-pointer"
              title="Làm mới số liệu"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#F5F5F4] hover:text-[#1C1917] cursor-pointer"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCopy(shortUrl, "short")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              {copiedType === "short" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Đã chép link ngắn
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Sao chép link ngắn
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQr(link);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5" />
              Xem mã QR
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(link);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Sửa link & UTM
            </button>
          </div>

          {/* 3 Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] p-3.5">
              <p className="text-[11px] text-[#57534E]">Tổng lượt bấm</p>
              <p className="text-xl font-bold text-[#1C1917] mt-0.5">{link.clicks}</p>
            </div>
            <div className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] p-3.5">
              <p className="text-[11px] text-[#57534E]">Thiết bị phổ biến</p>
              <p className="text-sm font-semibold text-[#1C1917] mt-1">
                {summarizeTop(events, (e) => e.device)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] p-3.5">
              <p className="text-[11px] text-[#57534E]">Quốc gia phổ biến</p>
              <p className="text-sm font-semibold text-[#1C1917] mt-1">
                {summarizeTop(events, (e) => e.country)}
              </p>
            </div>
          </div>

          {/* Destination & UTM Parameters */}
          <div className="rounded-xl border border-[#E7E5E4] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                <Tag className="h-3.5 w-3.5 text-[#0F766E]" />
                Link đích & Thông số UTM
              </div>
              <button
                type="button"
                onClick={() => handleCopy(link.url, "dest")}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                {copiedType === "dest" ? (
                  <>
                    <Check className="h-3 w-3" />
                    Đã chép URL đầy đủ
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Chép URL đầy đủ
                  </>
                )}
              </button>
            </div>

            <p className="rounded-lg bg-[#FAF9F6] border border-[#E7E5E4] px-3 py-2 font-mono text-xs text-[#44403C] break-all">
              {link.url}
            </p>

            {utmEntries.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {utmEntries.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-lg bg-emerald-50/50 border border-emerald-200/80 px-3 py-2"
                  >
                    <p className="text-[10px] font-medium text-emerald-800">
                      {item.label} <span className="font-mono opacity-75">({item.param})</span>
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#1C1917] mt-0.5 break-all">
                      {link.utm?.[item.key]}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#78716C]">
                Link này chưa gắn thông số UTM. Chị có thể bấm{" "}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(link);
                  }}
                  className="text-[#0F766E] font-medium hover:underline cursor-pointer"
                >
                  Sửa link & UTM
                </button>{" "}
                để thêm bất cứ lúc nào.
              </p>
            )}
          </div>

          {/* Device & Referrer Breakdown */}
          {events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E7E5E4] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-3">
                  <MonitorSmartphone className="h-3.5 w-3.5 text-[#0F766E]" />
                  Phân bổ thiết bị
                </div>
                <div className="space-y-2.5">
                  {deviceStats.map((row) => (
                    <div key={row.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-[#1C1917]">{row.label}</span>
                        <span className="text-[#57534E]">
                          {row.count} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F5F5F4] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F766E]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E7E5E4] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-3">
                  <Globe className="h-3.5 w-3.5 text-[#0F766E]" />
                  Nguồn truy cập (Referer)
                </div>
                <div className="space-y-2.5">
                  {refererStats.map((row) => (
                    <div key={row.label}>
                      <div className="flex justify-between text-xs mb-1 gap-2">
                        <span className="font-medium text-[#1C1917] truncate">{row.label}</span>
                        <span className="text-[#57534E] shrink-0">
                          {row.count} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F5F5F4] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-600"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Recent Clicks Log */}
          <div className="rounded-xl border border-[#E7E5E4] p-4">
            <h4 className="text-xs font-semibold text-[#1C1917] mb-3">
              Lịch sử lượt bấm gần đây ({events.length})
            </h4>

            {events.length === 0 ? (
              <div className="rounded-lg bg-[#FAF9F6] border border-dashed border-[#E7E5E4] py-6 text-center text-xs text-[#78716C]">
                Chưa có lượt bấm nào được ghi nhận. Hãy thử mở link ngắn để xem thống kê chi tiết nhé!
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5E4] max-h-60 overflow-y-auto">
                {events.map((ev, idx) => (
                  <div
                    key={`${ev.timestamp}-${idx}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#F5F5F4] px-1.5 py-0.5 font-medium text-[#1C1917]">
                        {ev.device}
                      </span>
                      <span className="text-[#44403C]">
                        {ev.os} • {ev.browser}
                      </span>
                      <span className="text-[#78716C]">•</span>
                      <span className="font-mono text-[11px] text-[#0F766E]">{ev.country}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#78716C]">
                      <span className="truncate max-w-[160px]" title={ev.referer}>
                        {ev.referer}
                      </span>
                      <span>•</span>
                      <span>{formatDateTime(ev.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
