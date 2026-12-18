"use client";
import { useState } from "react";
import { createClient } from "../../lib/supabase-browser";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const supabase = createClient();

  async function handleSignup(e) {
    e.preventDefault();
    setMsg("");
    if (password.length < 6) { setMsg("パスワードは6文字以上にしてください"); return; }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setLoading(false);
    if (error) { setMsg("登録できませんでした：" + error.message); return; }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="wrap">
        <div className="card" style={{ textAlign: "center" }}>
          <p style={{ fontWeight: 700, fontSize: 18 }}>確認メールを送りました</p>
          <p style={{ color: "var(--sub)", marginTop: 8 }}>
            {email} 宛てに届いたメールのリンクを開いて、登録を完了してください。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="logo">{[..."F.I PROJETTE"].map((c, i) => (
        <span key={i} style={{ "--i": i }}>{c === " " ? "\u00A0" : c}</span>
      ))}</div>
      <div className="card">
        <form onSubmit={handleSignup}>
          <div className="field">
            <input type="email" placeholder="メールアドレス" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <input type="password" placeholder="パスワード（6文字以上）" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn" type="submit" disabled={loading}>{loading ? "送信中…" : "確認メールを送る"}</button>
          <div className="err">{msg}</div>
        </form>
        <div className="sub">
          すでにアカウントをお持ちですか？ <button onClick={() => (location.href = "/login")}>ログイン</button>
        </div>
      </div>
    </div>
  );
}