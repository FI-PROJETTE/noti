"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin(e) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setMsg("メールアドレスかパスワードが違います"); return; }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="wrap">
      <div className="logo">{[..."F.I PROJETTE"].map((c, i) => (
        <span key={i} style={{ "--i": i }}>{c === " " ? "\u00A0" : c}</span>
      ))}</div>
      <div className="card">
        <form onSubmit={handleLogin}>
          <div className="field">
            <input type="email" placeholder="メールアドレス" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <input type="password" placeholder="パスワード" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn" type="submit" disabled={loading}>{loading ? "ログイン中…" : "ログイン"}</button>
          <div className="err">{msg}</div>
        </form>
        <div className="sub">
          アカウントをお持ちでないですか？ <button onClick={() => router.push("/signup")}>新規登録</button>
        </div>
        <div className="sub" style={{ marginTop: 6 }}>
          <button onClick={() => router.push("/reset-password")}>パスワードをお忘れですか？</button>
        </div>
      </div>
    </div>
  );
}