import { useMemo, useState } from "react";
import {
  Link2,
  Sparkles,
  Check,
  Copy,
  QrCode,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Tag,
} from "lucide-react";
import type { ShortLink, UtmParams } from "@/lib/types";
import { buildUrlWithUtm, cleanUtm } from "@/lib/validation";

interface CreateLinkFormProps {
  origin: string;
  onCreated: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
}

const UTM_PRESETS: Array<{ label: string; source: string; medium: string }> = [
  { label: "Facebook", source: "facebook", medium: "social" },
  { label: "Zalo", source: "zalo", medium: "social" },
  { label: "TikTok", source: "tiktok", medium: "video" },
  { label: "Email", source: "newsletter", medium: "email" },
  { label: "QR In ấn", source: "qr_code", medium: "offline" },
];

export function CreateLinkForm({ origin, onCreated, onOpenQr }: CreateLinkFormProps) {
  const [url, setUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");

  const [showUtm, setShowUtm] = useState(false);
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [utmTerm, setUtmTerm] = useState("");
  const [utmContent, setUtmContent] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCreated, setJustCreated] = useState<ShortLink | null>(null);
  const [copied, setCopied] = useState(false);

  const previewHost = origin ? origin.replace(/^https?:\/\//, "") : "localhost:3000";
  const cleanPreviewSlug = slug.trim().toLowerCase() || "ngau-nhien";

  const activeUtm: UtmParams | undefined = useMemo(
    () =>
      cleanUtm({
        source: utmSource,
        medium: utmMedium,
        campaign: utmCampaign,
        term: utmTerm,
        content: utmContent,
      }),
    [utmSource, utmMedium, utmCampaign, utmTerm, utmContent]
  );

  const utmCount = activeUtm ? Object.keys(activeUtm).length : 0;

  const destinationPreview = useMemo(() => {
    const trimmed = url.trim();
    if (!trimmed || !activeUtm) return "";
    const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    return buildUrlWithUtm(withScheme, activeUtm);
  }, [url, activeUtm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          slug,
          title,
          ...(activeUtm ? { utm: activeUtm } : {}),
        }),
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
      setUtmSource("");
      setUtmMedium("");
      setUtmCampaign("");
      setUtmTerm("");
      setUtmContent("");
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
            Dán đường dẫn dài, tùy chọn đặt đuôi dễ nhớ và gắn thông số UTM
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

        {/* Collapsible UTM Parameters */}
        <div className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6]/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowUtm((prev) => !prev)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-[#44403C] hover:bg-[#F5F5F4]/80 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Tag className="h-3.5 w-3.5 text-[#0F766E]" />
              Thêm thông số UTM (theo dõi nguồn & chiến dịch)
              {utmCount > 0 ? (
                <span className="rounded-full bg-[#0F766E] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {utmCount} thông số
                </span>
              ) : null}
            </span>
            {showUtm ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showUtm ? (
            <div className="px-4 pb-4 pt-2 border-t border-[#E7E5E4] bg-white space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#78716C] mr-1">Mẫu nhanh:</span>
                {UTM_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setUtmSource(preset.source);
                      setUtmMedium(preset.medium);
                    }}
                    className="rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#44403C] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                    Nguồn <span className="font-mono text-[#78716C]">(utm_source)</span>
                  </label>
                  <input
                    type="text"
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    placeholder="facebook, zalo, email..."
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                    Kênh <span className="font-mono text-[#78716C]">(utm_medium)</span>
                  </label>
                  <input
                    type="text"
                    value={utmMedium}
                    onChange={(e) => setUtmMedium(e.target.value)}
                    placeholder="social, cpc, banner..."
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                    Chiến dịch <span className="font-mono text-[#78716C]">(utm_campaign)</span>
                  </label>
                  <input
                    type="text"
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    placeholder="khai-truong-12..."
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                    Từ khóa <span className="font-mono text-[#78716C]">(utm_term)</span>
                  </label>
                  <input
                    type="text"
                    value={utmTerm}
                    onChange={(e) => setUtmTerm(e.target.value)}
                    placeholder="Tùy chọn..."
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                    Nội dung <span className="font-mono text-[#78716C]">(utm_content)</span>
                  </label>
                  <input
                    type="text"
                    value={utmContent}
                    onChange={(e) => setUtmContent(e.target.value)}
                    placeholder="nut-mua-ngay, bai-ghim..."
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {destinationPreview ? (
                <div className="rounded-lg bg-[#FAF9F6] border border-[#E7E5E4] px-3 py-2">
                  <p className="text-[10px] font-medium text-[#78716C] mb-0.5">
                    Link đích sau khi gắn UTM:
                  </p>
                  <p className="font-mono text-[11px] text-[#0F766E] break-all">
                    {destinationPreview}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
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
