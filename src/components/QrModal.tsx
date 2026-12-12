"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, X, Check, Copy } from "lucide-react";

interface QrModalProps {
  shortUrl: string;
  slug: string;
  title?: string;
  onClose: () => void;
}

export function QrModal({ shortUrl, slug, title, onClose }: QrModalProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shortUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#1C1917",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
      });
    return () => {
      active = false;
    };
  }, [shortUrl]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `qr-${slug}.png`;
    a.click();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-[#E7E5E4] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">Mã QR liên kết</h3>
            {title ? (
              <p className="text-xs text-[#57534E] mt-0.5 line-clamp-1">{title}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#F5F5F4] hover:text-[#1C1917] transition-colors"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center rounded-xl bg-[#FAF9F6] border border-[#E7E5E4] p-5 mb-4">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`Mã QR cho ${shortUrl}`}
              className="h-52 w-52 rounded-lg bg-white p-2 border border-[#E7E5E4]"
            />
          ) : (
            <div className="h-52 w-52 flex items-center justify-center text-xs text-[#78716C]">
              Đang tạo mã QR...
            </div>
          )}
          <p className="mt-3 font-mono text-xs text-[#0F766E] break-all text-center">
            {shortUrl}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F5F5F4] transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#0F766E]" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Sao chép link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!dataUrl}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-3 py-2.5 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            Tải mã QR
          </button>
        </div>
      </div>
    </div>
  );
}
