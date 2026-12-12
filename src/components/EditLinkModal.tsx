import { useMemo, useState } from "react";
import { X, Save, Tag } from "lucide-react";
import type { ShortLink } from "@/lib/types";
import { buildUrlWithUtm, cleanUtm, stripUtmFromUrl } from "@/lib/validation";

interface EditLinkModalProps {
  link: ShortLink;
  onClose: () => void;
  onUpdated: (updated: ShortLink) => void;
}

export function EditLinkModal({ link, onClose, onUpdated }: EditLinkModalProps) {
  const initialStripped = stripUtmFromUrl(link.baseUrl || link.url);
  const initialUtm = link.utm || initialStripped.utm;

  const [url, setUrl] = useState(initialStripped.baseUrl);
  const [title, setTitle] = useState(link.title);
  const [utmSource, setUtmSource] = useState(initialUtm?.source ?? "");
  const [utmMedium, setUtmMedium] = useState(initialUtm?.medium ?? "");
  const [utmCampaign, setUtmCampaign] = useState(initialUtm?.campaign ?? "");
  const [utmTerm, setUtmTerm] = useState(initialUtm?.term ?? "");
  const [utmContent, setUtmContent] = useState(initialUtm?.content ?? "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeUtm = useMemo(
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

  const previewFullUrl = useMemo(() => {
    const trimmed = url.trim();
    if (!trimmed) return "";
    const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    return buildUrlWithUtm(withScheme, activeUtm);
  }, [url, activeUtm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/links/${encodeURIComponent(link.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          title,
          utm: {
            source: utmSource,
            medium: utmMedium,
            campaign: utmCampaign,
            term: utmTerm,
            content: utmContent,
          },
        }),
      });
      const data = (await res.json()) as { link?: ShortLink; error?: string };
      if (!res.ok || !data.link) {
        setError(data.error || "Không thể cập nhật liên kết.");
        return;
      }
      onUpdated(data.link);
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E7E5E4] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">Chỉnh sửa liên kết</h3>
            <p className="text-xs font-mono text-[#0F766E] mt-0.5">/{link.slug}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#F5F5F4] hover:text-[#1C1917] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              Đường dẫn gốc (URL đích)
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              placeholder="https://..."
            />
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
              className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              placeholder="Ví dụ: Báo cáo tháng 12"
            />
          </div>

          <div className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
              <Tag className="h-3.5 w-3.5 text-[#0F766E]" />
              Thông số UTM (tùy chọn)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="utm_source (vd: facebook)"
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:outline-none"
              />
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="utm_medium (vd: social)"
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:outline-none"
              />
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="utm_campaign (vd: khai-truong)"
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:outline-none"
              />
              <input
                type="text"
                value={utmTerm}
                onChange={(e) => setUtmTerm(e.target.value)}
                placeholder="utm_term (tùy chọn)"
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              placeholder="utm_content (vd: bai-ghim)"
              className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0F766E] focus:outline-none"
            />
            {previewFullUrl ? (
              <p className="font-mono text-[11px] text-[#0F766E] break-all pt-1">
                Đích: {previewFullUrl}
              </p>
            ) : null}
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-medium text-[#57534E] hover:bg-[#F5F5F4] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
