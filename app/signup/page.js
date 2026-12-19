"use client";
import { useState } from "react";
import { createClient } from "../../lib/supabase-browser";
import { TERMS_TEXT, PRIVACY_TEXT } from "../legal-content";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [modal, setModal] = useState(null);
  const supabase = createClient();

  async function handleSignup(e) {
    e.preventDefault();
    setMsg("");
    if (!agreed) { setMsg("利用規約とプライバシーポリシーへの同意が必要です"); return; }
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
          <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, color: "var(--sub)", marginBottom: 14, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ width: "auto", marginTop: 2 }}
            />
            <span>
              <button type="button" onClick={(e) => { e.preventDefault(); setModal("terms"); }} style={{ color: "var(--cd)", textDecoration: "underline" }}>利用規約</button>
              と
              <button type="button" onClick={(e) => { e.preventDefault(); setModal("privacy"); }} style={{ color: "var(--cd)", textDecoration: "underline" }}>プライバシーポリシー</button>
              に同意します
            </span>
          </label>
          <button className="btn" type="submit" disabled={loading || !agreed}>{loading ? "送信中…" : "確認メールを送る"}</button>
          <div className="err">{msg}</div>
        </form>
        <div className="sub">
          すでにアカウントをお持ちですか？ <button onClick={() => (location.href = "/login")}>ログイン</button>
        </div>
      </div>

      {modal && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="sheet">
            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.9 }}>
              {modal === "terms" ? TERMS_TEXT : PRIVACY_TEXT}
            </div>
            <button className="btn" style={{ marginTop: 16 }} onClick={() => setModal(null)}>閉じる</button>
          </div>
        </div>
      )}
    </div>
  );
}