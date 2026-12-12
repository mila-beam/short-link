"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Database,
  HardDrive,
  Link as LinkIcon,
  LogOut,
  MousePointerClick,
  Sparkles,
} from "lucide-react";
import type { ShortLink, StorageMode } from "@/lib/storage";
import { CreateLinkForm } from "./CreateLinkForm";
import { EditLinkModal } from "./EditLinkModal";
import { LinkList } from "./LinkList";
import { LoginGate } from "./LoginGate";
import { QrModal } from "./QrModal";

export function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [authenticated, setAuthenticated] = useState(true);
  const [storageMode, setStorageMode] = useState<StorageMode>("local-json");
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [origin, setOrigin] = useState("http://localhost:3000");

  const [qrTarget, setQrTarget] = useState<ShortLink | null>(null);
  const [editTarget, setEditTarget] = useState<ShortLink | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const statusRes = await fetch("/api/auth/status", { cache: "no-store" });
      const statusData = await statusRes.json();
      setAuthRequired(Boolean(statusData.authRequired));
      setAuthenticated(Boolean(statusData.authenticated));
      if (statusData.storageMode) {
        setStorageMode(statusData.storageMode);
      }

      if (statusData.authenticated) {
        const linksRes = await fetch("/api/links", { cache: "no-store" });
        if (linksRes.ok) {
          const linksData = await linksRes.json();
          setLinks(linksData.links ?? []);
          if (linksData.storageMode) {
            setStorageMode(linksData.storageMode);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreated = (newLink: ShortLink) => {
    setLinks((prev) => [newLink, ...prev]);
  };

  const handleUpdated = (updated: ShortLink) => {
    setLinks((prev) => prev.map((l) => (l.slug === updated.slug ? updated : l)));
  };

  const handleDelete = async (slug: string) => {
    const res = await fetch(`/api/links/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLinks((prev) => prev.filter((l) => l.slug !== slug));
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setLinks([]);
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <div className="text-sm text-[#57534E]">Đang tải dữ liệu...</div>
      </main>
    );
  }

  if (authRequired && !authenticated) {
    return <LoginGate onSuccess={loadData} />;
  }

  const totalClicks = links.reduce((sum, item) => sum + item.clicks, 0);
  const topLink =
    links.length > 0
      ? links.reduce((best, cur) => (cur.clicks > best.clicks ? cur : best), links[0])
      : null;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      <header className="border-b border-[#E7E5E4] bg-white/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-xs">
              <LinkIcon className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-[#1C1917]">
                Rút Gọn Link
              </h1>
              <p className="text-[11px] text-[#78716C] hidden sm:block">
                Trình rút gọn & quản lý liên kết cá nhân
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {storageMode === "upstash-redis" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800">
                <Database className="h-3.5 w-3.5" />
                Cloud (Upstash Redis)
              </span>
            ) : storageMode === "memory-warning" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                Bộ nhớ tạm (chưa gắn Redis)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F4] border border-[#E7E5E4] px-3 py-1 text-xs font-medium text-[#57534E]">
                <HardDrive className="h-3.5 w-3.5" />
                Lưu trên máy (Local)
              </span>
            )}

            {authRequired ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-3 py-1.5 text-xs font-medium text-[#57534E] hover:bg-[#F5F5F4] hover:text-[#1C1917] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {storageMode === "memory-warning" ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Đang chạy trên Vercel nhưng chưa kết nối Upstash Redis</p>
              <p className="mt-0.5 text-amber-800">
                Dữ liệu hiện chỉ lưu tạm trong bộ nhớ và sẽ mất khi server khởi động lại. Chị hãy vào tab <strong>Storage</strong> trên Vercel để gắn <strong>Upstash Redis (miễn phí)</strong> nhé.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E7E5E4] p-4 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
              <LinkIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Tổng số link</p>
              <p className="text-xl font-bold text-[#1C1917]">{links.length}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E7E5E4] p-4 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
              <MousePointerClick className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Tổng lượt bấm</p>
              <p className="text-xl font-bold text-[#1C1917]">{totalClicks}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E7E5E4] p-4 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#57534E]">Link nổi bật nhất</p>
              <p className="text-sm font-semibold font-mono text-[#1C1917] truncate">
                {topLink && topLink.clicks > 0
                  ? `/${topLink.slug} (${topLink.clicks})`
                  : "Chưa có lượt bấm"}
              </p>
            </div>
          </div>
        </div>

        <CreateLinkForm
          origin={origin}
          onCreated={handleCreated}
          onOpenQr={(link) => setQrTarget(link)}
        />

        <LinkList
          links={links}
          origin={origin}
          onOpenQr={(link) => setQrTarget(link)}
          onEdit={(link) => setEditTarget(link)}
          onDelete={handleDelete}
        />
      </main>

      {qrTarget ? (
        <QrModal
          shortUrl={`${origin}/${qrTarget.slug}`}
          slug={qrTarget.slug}
          title={qrTarget.title}
          onClose={() => setQrTarget(null)}
        />
      ) : null}

      {editTarget ? (
        <EditLinkModal
          link={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={handleUpdated}
        />
      ) : null}
    </div>
  );
}
