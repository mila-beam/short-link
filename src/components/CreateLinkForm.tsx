import { useState } from "react";
import { Link2, Sparkles, Check, Copy, QrCode, ArrowRight } from "lucide-react";
import type { ShortLink } from "@/lib/types";

interface CreateLinkFormProps {
  origin: string;
  onCreated: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
}

export function CreateLinkForm({ origin, onCreated, onOpenQr }: CreateLinkFormProps) {
  const [url, setUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCreated, setJustCreated] = useState<ShortLink | null>(null);
  const [copied, setCopied] = useState(false);

  const previewHost = origin ? origin.replace(/^https?:\/\//, "") : "localhost:3000";
  const cleanPreviewSlug = slug.trim().toLowerCase() || "ngau-nhien";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, slug, title }),
      });
      const data = (await res.json()) as { link?: ShortLink; error?: string };
      if (!res.ok || !data.link) {
        setError(data.error || "Không thể tạo liên kết.");
        return;
      }

      const created: ShortLink = data.link;
      onCreated(created);
      setJustCreated(created);
      setUrl("");
      setSlug("");
      setTitle("");
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCreated = async () => {
    if (!justCreated) return;
    const full = `${origin}/${justCreated.slug}`;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="rounded-2xl bg-white border border-[#E7E5E4] p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E]/10 text-[#0F766E]">
          <Link2 className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#1C1917]">Tạo link rút gọn mới</h2>
          <p className="text-xs text-[#57534E]">
            Dán đường dẫn dài và tùy chọn đặt đuôi dễ nhớ theo ý chị
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            Link gốc cần rút gọn <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://docs.google.com/document/d/..."
            className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-4 py-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0F766E] focus:bg-white focus:outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              Đuôi link tự chọn (để trống = tạo ngẫu nhiên)
            </label>
            <div className="flex items-center rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] focus-within:border-[#0F766E] focus-within:bg-white transition-colors overflow-hidden">
              <span className="pl-3.5 pr-1 text-xs font-mono text-[#78716C] select-none shrink-0">
                {previewHost}/
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="bao-cao"
                className="w-full bg-transparent py-2.5 pr-3.5 text-sm font-mono text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#78716C]">
              Xem trước: <span className="font-mono text-[#0F766E]">{previewHost}/{cleanPreviewSlug}</span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              Tên gợi nhớ / Ghi chú (tùy chọn)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Ví dụ: Tài liệu họp thứ 2"
              className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0F766E] focus:bg-white focus:outline-none transition-colors"
            />
          </div>
        </div>

        {error ? (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? "Đang tạo..." : "Rút gọn ngay"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {justCreated ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-800 mb-0.5">
              Đã tạo link rút gọn thành công!
            </p>
            <a
              href={`/${justCreated.slug}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-sm font-semibold text-[#0F766E] hover:underline break-all"
            >
              {origin}/{justCreated.slug}
            </a>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCreated}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-emerald-200 px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              {copied ? (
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
              onClick={() => onOpenQr(justCreated)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-emerald-200 px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5" />
              Mã QR
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
