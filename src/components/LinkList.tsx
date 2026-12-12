import { useState } from "react";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  MousePointerClick,
  Pencil,
  QrCode,
  Search,
  Trash2,
} from "lucide-react";
import type { ShortLink } from "@/lib/types";

interface LinkListProps {
  links: ShortLink[];
  origin: string;
  onOpenDetail: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
  onEdit: (link: ShortLink) => void;
  onDelete: (slug: string) => Promise<void>;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function LinkList({
  links,
  origin,
  onOpenDetail,
  onOpenQr,
  onEdit,
  onDelete,
}: LinkListProps) {
  const [query, setQuery] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  const filtered = links.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.slug.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q)
    );
  });

  const handleCopy = async (slug: string) => {
    const full = `${origin}/${slug}`;
    await navigator.clipboard.writeText(full);
    setCopiedSlug(slug);
    setTimeout(() => {
      setCopiedSlug((prev) => (prev === slug ? null : prev));
    }, 1800);
  };

  const handleDelete = async (slug: string) => {
    if (!window.confirm(`Chị chắc chắn muốn xóa link "/${slug}" chứ?`)) {
      return;
    }
    setDeletingSlug(slug);
    try {
      await onDelete(slug);
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-[#E7E5E4] p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-[#1C1917]">
            Danh sách liên kết ({links.length})
          </h2>
          <p className="text-xs text-[#57534E]">
            Quản lý, sao chép nhanh, tạo mã QR và theo dõi lượt bấm
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên, đuôi hoặc URL..."
            className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] pl-9 pr-3.5 py-2 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E7E5E4] bg-[#FAF9F6] py-10 px-4 text-center">
          <p className="text-sm font-medium text-[#57534E]">
            {links.length === 0
              ? "Chưa có liên kết nào được tạo."
              : "Không tìm thấy liên kết phù hợp."}
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            {links.length === 0
              ? "Hãy dán một link dài ở khung phía trên để bắt đầu nhé!"
              : "Thử tìm với từ khóa khác xem sao chị nhé."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E7E5E4]">
          {filtered.map((item) => {
            const shortDisplay = `${origin.replace(/^https?:\/\//, "")}/${item.slug}`;
            const isCopied = copiedSlug === item.slug;

            return (
              <div
                key={item.slug}
                className="py-4 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/${item.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-sm font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
                    >
                      {shortDisplay}
                      <ExternalLink className="h-3 w-3 opacity-70" />
                    </a>
                    {item.title ? (
                      <span className="rounded-md bg-[#F5F5F4] px-2 py-0.5 text-xs font-medium text-[#44403C]">
                        {item.title}
                      </span>
                    ) : null}
                    {item.utm && Object.keys(item.utm).length > 0 ? (
                      <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        UTM
                      </span>
                    ) : null}
                  </div>

                  <p
                    className="mt-1 text-xs text-[#57534E] truncate max-w-2xl"
                    title={item.url}
                  >
                    {item.url}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[#78716C]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#44403C]">
                      <MousePointerClick className="h-3.5 w-3.5 text-[#0F766E]" />
                      {item.clicks} lượt bấm
                    </span>
                    <span>•</span>
                    <span>Tạo ngày {formatDate(item.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.slug)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                        Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Sao chép
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E]/30 bg-emerald-50/50 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-emerald-50 transition-colors cursor-pointer"
                    title="Xem chi tiết & thống kê lượt bấm"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Chi tiết
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenQr(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                    title="Xem & tải mã QR"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:bg-[#F5F5F4] hover:text-[#1C1917] transition-colors cursor-pointer"
                    title="Chỉnh sửa"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Sửa
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.slug)}
                    disabled={deletingSlug === item.slug}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 disabled:opacity-50 transition-colors cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
