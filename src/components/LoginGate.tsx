import { useState } from "react";
import { Lock, ArrowRight } from "lucide-react";

interface LoginGateProps {
  onSuccess: () => void;
}

export function LoginGate({ onSuccess }: LoginGateProps) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Mật khẩu không đúng.");
        return;
      }
      onSuccess();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6]">
      <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E7E5E4] p-7 shadow-sm">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold text-center text-[#1C1917] mb-1">
          Trang quản lý riêng tư
        </h1>
        <p className="text-xs text-center text-[#57534E] mb-5">
          Nhập mật khẩu quản trị để tạo và quản lý các liên kết rút gọn.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            placeholder="Nhập mật khẩu..."
            className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />

          {error ? (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors"
          >
            {loading ? "Đang kiểm tra..." : "Đăng nhập"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
