"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase-browser";
import { compressImage } from "../../../lib/compress";
import { uploadToImageKit } from "../../../lib/imagekit-upload";
import MorphPage from "../../MorphPage";

export default function EditProfile() {
  const [myId, setMyId] = useState(null);
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [bannerUrl, setBannerUrl] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setMyId(user.id);
      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (p) {
        setHandle(p.handle);
        setName(p.name);
        setBio(p.bio ?? "");
        setAvatarUrl(p.avatar_url);
        setBannerUrl(p.banner_url);
      }
    })();
  }, []);

  function pickAvatar(e) {
    const f = e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    setAvatarPreview(URL.createObjectURL(f));
  }
  function pickBanner(e) {
    const f = e.target.files[0];
    if (!f) return;
    setBannerFile(f);
    setBannerPreview(URL.createObjectURL(f));
  }

  async function save() {
    setMsg("");
    setSaving(true);
    try {
      let avatar_path,
        avatar_url_new = avatarUrl,
        banner_path,
        banner_url_new = bannerUrl;
      if (avatarFile) {
        const blob = await compressImage(avatarFile, 300);
        const up = await uploadToImageKit(
          blob,
          `avatar-${Date.now()}.jpg`,
          `/avatars/${myId}`,
        );
        avatar_path = up.fileId;
        avatar_url_new = up.url;
      }
      if (bannerFile) {
        const blob = await compressImage(bannerFile, 900);
        const up = await uploadToImageKit(
          blob,
          `banner-${Date.now()}.jpg`,
          `/banners/${myId}`,
        );
        banner_path = up.fileId;
        banner_url_new = up.url;
      }
      const payload = {
        name: name.trim(),
        bio: bio.trim(),
        avatar_url: avatar_url_new,
        banner_url: banner_url_new,
      };
      if (avatar_path) payload.avatar_path = avatar_path;
      if (banner_path) payload.banner_path = banner_path;

      const { error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", myId);
      if (error) throw error;
      router.push(`/u/${handle}`);
    } catch (err) {
      setMsg("保存できませんでした：" + err.message);
    }
    setSaving(false);
  }

  const bannerShow = bannerPreview || bannerUrl;
  const avatarShow = avatarPreview || avatarUrl;

  return (
    <MorphPage>
      <div
        style={{ maxWidth: 480, margin: "0 auto", padding: "20px 20px 120px" }}
      >
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 16 }}>
          プロフィールを編集
        </h1>

        <p style={{ fontSize: 13, color: "var(--sub)", marginBottom: 8 }}>
          プレビュー
        </p>
        <div
          className="card"
          style={{ padding: 0, overflow: "hidden", marginBottom: 20 }}
        >
          {bannerShow ? (
            <img
              src={bannerShow}
              style={{ width: "100%", height: 110, objectFit: "cover" }}
            />
          ) : (
            <div
              style={{ width: "100%", height: 110, background: "var(--cl)" }}
            />
          )}
          <div style={{ padding: "0 14px 14px" }}>
            {avatarShow ? (
              <img
                src={avatarShow}
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "3px solid var(--bg)",
                  marginTop: -34,
                }}
              />
            ) : (
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  background: "var(--cl)",
                  border: "3px solid var(--bg)",
                  marginTop: -34,
                }}
              />
            )}
            <div style={{ fontWeight: 700, marginTop: 6 }}>
              {name || "アカウント名"}
            </div>
            <div style={{ color: "var(--sub)", fontSize: 13 }}>@{handle}</div>
            <div style={{ fontSize: 14, marginTop: 4 }}>{bio}</div>
          </div>
        </div>

        <div className="field">
          <input
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="アカウント名"
          />
        </div>
        <div className="field">
          <textarea
            maxLength={100}
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="自己紹介"
          />
        </div>
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <label
            className="btn ghost"
            style={{ width: "auto", padding: "8px 16px", textAlign: "center" }}
          >
            プロフィール画像
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={pickAvatar}
            />
          </label>
          <label
            className="btn ghost"
            style={{ width: "auto", padding: "8px 16px", textAlign: "center" }}
          >
            背景画像
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={pickBanner}
            />
          </label>
        </div>
        <button className="btn" onClick={save} disabled={saving}>
          {saving ? "保存中…" : "保存する"}
        </button>
        <div className="err">{msg}</div>
      </div>
    </MorphPage>
  );
}
