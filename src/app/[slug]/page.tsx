import Link from "next/link";
import { redirect } from "next/navigation";
import { Link2Off, ArrowLeft } from "lucide-react";
import { getLink, incrementClicks } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function RedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const link = await getLink(slug);

  if (link) {
    await incrementClicks(link.slug);
    redirect(link.url);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6]">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E7E5E4] p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          <Link2Off className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-[#1C1917] mb-2">
          Không tìm thấy liên kết này
        </h1>
        <p className="text-sm text-[#57534E] mb-6 leading-relaxed">
          Đuôi link <span className="font-mono font-medium text-[#1C1917]">/{slug}</span> không tồn tại hoặc đã bị xóa.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#115E59] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Về trang quản lý
        </Link>
      </div>
    </main>
  );
}
