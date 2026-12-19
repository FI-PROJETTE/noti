"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";
import { compressImage } from "../../lib/compress";
import { uploadToImageKit } from "../../lib/imagekit-upload";

const STEPS = ["name", "handle", "profile", "welcome"];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState(null);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const bannerRef = useRef();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { router.push("/login"); return; }
      setUserId(data.user.id);
    });
  }, []);

  async function next() { setMsg(""); setStep((s) => s + 1); }
  function back() { setMsg(""); setStep((s) => s - 1); }

  async function submitName(e) {
    e.preventDefault();
    if (!name.trim()) { setMsg("アカウント名を入力してください"); return; }
    next();
  }

  async function submitHandle(e) {
    e.preventDefault();
    const h = handle.trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{3,15}$/.test(h)) {
      setMsg("英数字と _ で3〜15字にしてください"); return;
    }
    setLoading(true);
    const { data: available } = await supabase.rpc("handle_available", { h });
    setLoading(false);
    if (!available) { setMsg("そのバンドルIDはすでに使われています"); return; }
    setHandle(h);
    next();
  }

  function pickAvatar(e) {
    const f = e.target.files[0]; if (!f) return;
    setAvatarFile(f); setAvatarPreview(URL.createObjectURL(f));
  }
  function pickBanner(e) {
    const f = e.target.files[0]; if (!f) return;
    setBannerFile(f); setBannerPreview(URL.createObjectURL(f));
  }

  async function finish(skip) {
    setLoading(true);
    setMsg("");
    try {
      let avatar_path = null, avatar_url = null, banner_path = null, banner_url = null;

      if (!skip && avatarFile) {
        const blob = await compressImage(avatarFile, 300);
        const up = await uploadToImageKit(blob, `avatar-${Date.now()}.jpg`, `/avatars/${userId}`);
        avatar_path = up.fileId; avatar_url = up.url;
      }
      if (!skip && bannerFile) {
        const blob = await compressImage(bannerFile, 900);
        const up = await uploadToImageKit(blob, `banner-${Date.now()}.jpg`, `/banners/${userId}`);
        banner_path = up.fileId; banner_url = up.url;
      }

      const { error } = await supabase.from("profiles").update({
        name: name.trim(),
        handle,
        bio: skip ? "" : bio.trim(),
        ...(avatar_path ? { avatar_path, avatar_url } : {}),
        ...(banner_path ? { banner_path, banner_url } : {}),
      }).eq("id", userId);

      if (error) throw error;
      setStep(3);
    } catch (err) {
      setMsg("保存できませんでした：" + err.message);
    }
    setLoading(false);
  }

  const dots = (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 20 }}>
      {STEPS.map((_, i) => (
        <div key={i} style={{
          width: i === step ? 20 : 8, height: 8, borderRadius: 99,
          background: i <= step ? "var(--c)" : "var(--line)",
          transition: "all .3s",
        }} />
      ))}
    </div>
  );

  return (
    <div className="wrap">
      {dots}
      <div className="card" key={step} style={{ animation: "in .35s ease both" }}>
        {step === 0 && (
          <form onSubmit={submitName}>
            <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>お名前を教えてください</p>
            <div className="field">
              <input autoFocus maxLength={20} placeholder="アカウント名" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <button className="btn" type="submit">次へ</button>
            <div className="err">{msg}</div>
          </form>
        )}

        {step === 1 && (
          <form onSubmit={submitHandle}>
            <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>バンドルIDを決めましょう</p>
            <p style={{ color: "var(--sub)", fontSize: 13, marginBottom: 10 }}>@から始まる、あなた専用のIDです。英数字と _ で3〜15字。</p>
            <div className="field">
              <input autoFocus placeholder="例：mio_draws" value={handle} onChange={(e) => setHandle(e.target.value)} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={back}>戻る</button>
              <button className="btn" style={{ flex: 2 }} type="submit" disabled={loading}>{loading ? "確認中…" : "次へ"}</button>
            </div>
            <div className="err">{msg}</div>
          </form>
        )}

        {step === 2 && (
          <div>
            <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>プロフィールを設定しましょう</p>
            <p style={{ color: "var(--sub)", fontSize: 13, marginBottom: 10 }}>あとからいつでも変更できます。スキップもできます。</p>

            <label style={{ display: "block", marginBottom: 10 }}>
              <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 4 }}>プロフィール画像</div>
              {avatarPreview
                ? <img src={avatarPreview} style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }} />
                : <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--cl)", display: "grid", placeItems: "center", color: "var(--cd)", fontSize: 12 }}>選ぶ</div>}
              <input type="file" accept="image/*" onChange={pickAvatar} style={{ display: "none" }} />
            </label>

            <div
              onClick={() => bannerRef.current.click()}
              style={{ width: "100%", aspectRatio: "16/6", borderRadius: 14, overflow: "hidden", cursor: "pointer", marginBottom: 10 }}
            >
              <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 4 }}>背景画像</div>
              {bannerPreview ? (
                <img key={bannerPreview} src={bannerPreview} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              ) : (
                <div style={{ width: "100%", height: "100%", background: "var(--cl)", display: "grid", placeItems: "center", color: "var(--cd)", fontSize: 13 }}>選ぶ</div>
              )}
            </div>
            <input ref={bannerRef} type="file" accept="image/*" onChange={pickBanner} style={{ display: "none" }} />

            <div className="field">
              <textarea rows={3} maxLength={100} placeholder="自己紹介" value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn ghost" style={{ flex: 1 }} onClick={() => finish(true)} disabled={loading}>スキップ</button>
              <button className="btn" style={{ flex: 2 }} onClick={() => finish(false)} disabled={loading}>{loading ? "保存中…" : "保存して完了"}</button>
            </div>
            <div className="err">{msg}</div>
          </div>
        )}

        {step === 3 && (
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 28, marginBottom: 6 }}>🎉</p>
            <p style={{ fontWeight: 900, fontSize: 20, color: "var(--c)" }}>ようこそ、{name}さん！</p>
            <p style={{ color: "var(--sub)", margin: "8px 0 20px" }}>@{handle} として、F.I PROJETTEを始めましょう。</p>
            <button className="btn" onClick={() => { router.push("/"); router.refresh(); }}>はじめる</button>
          </div>
        )}
      </div>
    </div>
  );
}