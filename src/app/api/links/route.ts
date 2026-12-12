import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createLink, getStorageMode, listLinks } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const links = await listLinks();
    return NextResponse.json({
      links,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    console.error("GET /api/links error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách liên kết." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  let body: { url?: string; slug?: string; title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  try {
    const result = await createLink({
      url: typeof body.url === "string" ? body.url : "",
      slug: typeof body.slug === "string" ? body.slug : undefined,
      title: typeof body.title === "string" ? body.title : undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ link: result.link }, { status: 201 });
  } catch (err) {
    console.error("POST /api/links error:", err);
    return NextResponse.json(
      { error: "Có lỗi xảy ra khi tạo liên kết." },
      { status: 500 }
    );
  }
}
