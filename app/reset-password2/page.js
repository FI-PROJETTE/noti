"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";

export default function ResetPasswordRequest() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function submit(e) {
    e.preventDefault();
    setMsg(""); setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/reset-password/update`,
    });
    setLoading(false);
    if (error) { setMsg("送信できませんでした：" + error.message); return; }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="wrap">
        <div className="card" style={{ textAlign: "center" }}>
          <p style={{ fontWeight: 700, fontSize: 18 }}>メールを送りました</p>
          <p style={{ color: "var(--sub)", marginTop: 8 }}>
            {email} 宛てに届いたメールのリンクから、パスワードを再設定してください。
          </p>
          <button className="btn ghost" style={{ marginTop: 16 }} onClick={() => router.push("/login")}>ログイン画面に戻る</button>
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
        <p style={{ fontWeight: 700, fontSize: 17, marginBottom: 8 }}>パスワードの再設定</p>
        <p style={{ color: "var(--sub)", fontSize: 14, marginBottom: 16 }}>
          登録したメールアドレスに、再設定用のリンクを送ります。
        </p>
        <form onSubmit={submit}>
          <div className="field">
            <input type="email" placeholder="メールアドレス" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn" type="submit" disabled={loading}>{loading ? "送信中…" : "再設定メールを送る"}</button>
          <div className="err">{msg}</div>
        </form>
        <div className="sub">
          <button onClick={() => router.push("/login")}>ログイン画面に戻る</button>
        </div>
      </div>
    </div>
  );
}