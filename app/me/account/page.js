"use client";
import { useState, useEffect } from "react";
import { createClient } from "../../../lib/supabase-browser";
import MorphPage from "../../MorphPage";

export default function AccountInfo() {
  const [email, setEmail] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [msg, setMsg] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email);
        setCreatedAt(new Date(data.user.created_at).toLocaleDateString("ja-JP"));
      }
    });
  }, []);

  async function changePassword(e) {
    e.preventDefault();
    setMsg(""); setSuccess("");

    if (!oldPassword) { setMsg("現在のパスワードを入力してください"); return; }
    if (newPassword.length < 6) { setMsg("新しいパスワードは6文字以上にしてください"); return; }
    if (newPassword !== newPassword2) { setMsg("新しいパスワード（確認）が一致しません"); return; }

    setSaving(true);
    try {
      const { error: checkError } = await supabase.auth.signInWithPassword({ email, password: oldPassword });
      if (checkError) {
        setMsg("現在のパスワードが正しくありません");
        setSaving(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setSuccess("パスワードを変更しました");
      setOldPassword(""); setNewPassword(""); setNewPassword2("");
    } catch (err) {
      setMsg("変更できませんでした：" + err.message);
    }
    setSaving(false);
  }

  return (
    <MorphPage>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "72px 20px 120px" }}>
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 20 }}>アカウント情報</h1>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: "var(--sub)" }}>メールアドレス</div>
            <div>{email}</div>
          </div>
          <div>
            <div style={{ fontSize: 13, color: "var(--sub)" }}>登録日</div>
            <div>{createdAt}</div>
          </div>
        </div>

        <div className="card">
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>パスワードを変更</p>
          <form onSubmit={changePassword}>
            <div className="field">
              <input type="password" placeholder="現在のパスワード" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
            </div>
            <div className="field">
              <input type="password" placeholder="新しいパスワード（6文字以上）" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="field">
              <input type="password" placeholder="新しいパスワード（確認）" value={newPassword2} onChange={(e) => setNewPassword2(e.target.value)} />
            </div>
            <button className="btn" type="submit" disabled={saving}>{saving ? "変更中…" : "パスワードを変更する"}</button>
            {msg && <div className="err">{msg}</div>}
            {success && <div style={{ color: "var(--c)", fontSize: 13, marginTop: 10 }}>{success}</div>}
          </form>
        </div>
      </div>
    </MorphPage>
  );
}