import { useCallback, useEffect, useState } from "react";
import {
  Database,
  Link as LinkIcon,
  LogOut,
  MousePointerClick,
  Sparkles,
} from "lucide-react";
import type { ShortLink } from "@/lib/types";
import { CreateLinkForm } from "./CreateLinkForm";
import { EditLinkModal } from "./EditLinkModal";
import { LinkDetailModal } from "./LinkDetailModal";
import { LinkList } from "./LinkList";
import { LoginGate } from "./LoginGate";
import { QrModal } from "./QrModal";

export function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [authenticated, setAuthenticated] = useState(true);
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [origin, setOrigin] = useState("http://localhost:3000");

  const [qrTarget, setQrTarget] = useState<ShortLink | null>(null);
  const [editTarget, setEditTarget] = useState<ShortLink | null>(null);
  const [detailTarget, setDetailTarget] = useState<ShortLink | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const statusRes = await fetch("/api/auth/status", { cache: "no-store" });
      const statusData = (await statusRes.json()) as {
        authRequired?: boolean;
        authenticated?: boolean;
      };
      setAuthRequired(Boolean(statusData.authRequired));
      setAuthenticated(Boolean(statusData.authenticated));

      if (statusData.authenticated) {
        const linksRes = await fetch("/api/links", { cache: "no-store" });
        if (linksRes.ok) {
          const linksData = (await linksRes.json()) as { links?: ShortLink[] };
          setLinks(linksData.links ?? []);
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
    setDetailTarget((prev) => (prev && prev.slug === updated.slug ? updated : prev));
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800">
              <Database className="h-3.5 w-3.5" />
              Cloudflare KV
            </span>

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
          onOpenDetail={(link) => setDetailTarget(link)}
          onOpenQr={(link) => setQrTarget(link)}
          onEdit={(link) => setEditTarget(link)}
          onDelete={handleDelete}
        />
      </main>

      {detailTarget ? (
        <LinkDetailModal
          link={detailTarget}
          origin={origin}
          onClose={() => setDetailTarget(null)}
          onRefresh={handleUpdated}
          onOpenQr={(link) => setQrTarget(link)}
          onEdit={(link) => setEditTarget(link)}
        />
      ) : null}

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
