"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase-browser";

export default function UpdatePassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setReady(!!data.session);
    });
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (password.length < 6) { setMsg("パスワードは6文字以上にしてください"); return; }
    if (password !== password2) { setMsg("確認用のパスワードが一致しません"); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { setMsg("変更できませんでした：" + error.message); return; }
    setDone(true);
  }

  if (!ready) {
    return (
      <div className="wrap">
        <div className="card" style={{ textAlign: "center" }}>
          <p style={{ color: "var(--sub)" }}>
            このリンクは無効か、期限切れです。もう一度、パスワードの再設定をお試しください。
          </p>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => router.push("/reset-password")}>再設定をやり直す</button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="wrap">
        <div className="card" style={{ textAlign: "center" }}>
          <p style={{ fontWeight: 700, fontSize: 18 }}>パスワードを変更しました</p>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => router.push("/")}>ホームへ</button>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="card">
        <p style={{ fontWeight: 700, fontSize: 17, marginBottom: 16 }}>新しいパスワードを設定</p>
        <form onSubmit={submit}>
          <div className="field">
            <input type="password" placeholder="新しいパスワード（6文字以上）" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="field">
            <input type="password" placeholder="新しいパスワード（確認）" value={password2} onChange={(e) => setPassword2(e.target.value)} required />
          </div>
          <button className="btn" type="submit" disabled={loading}>{loading ? "変更中…" : "変更する"}</button>
          <div className="err">{msg}</div>
        </form>
      </div>
    </div>
  );
}