import { NextResponse } from "next/server";
import { isAuthRequired, isAuthenticated } from "@/lib/auth";
import { getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const authRequired = isAuthRequired();
  const authenticated = await isAuthenticated();
  const storageMode = getStorageMode();

  return NextResponse.json({
    authRequired,
    authenticated,
    storageMode,
  });
}
