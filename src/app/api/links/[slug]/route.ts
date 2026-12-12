import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteLink, updateLink } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { slug } = await context.params;
  let body: { url?: string; title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  try {
    const result = await updateLink(slug, {
      url: typeof body.url === "string" ? body.url : undefined,
      title: typeof body.title === "string" ? body.title : undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ link: result.link });
  } catch (err) {
    console.error("PATCH /api/links/[slug] error:", err);
    return NextResponse.json(
      { error: "Có lỗi xảy ra khi cập nhật liên kết." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { slug } = await context.params;
  try {
    const deleted = await deleteLink(slug);
    if (!deleted) {
      return NextResponse.json({ error: "Không tìm thấy liên kết này." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/links/[slug] error:", err);
    return NextResponse.json(
      { error: "Có lỗi xảy ra khi xóa liên kết." },
      { status: 500 }
    );
  }
}
