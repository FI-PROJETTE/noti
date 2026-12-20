"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";
import { compressImage } from "../../lib/compress";

export default function PostPage() {
  const [userId, setUserId] = useState(null);
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef();
  const router = useRouter();
  const supabase = createClient();

  function pickImage(e) {
    const f = e.target.files[0]; if (!f) return;
    setImgFile(f); setImgPreview(URL.createObjectURL(f));
  }
  function clearImage() {
    setImgFile(null); setImgPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submitPost(e) {
    e.preventDefault();
    setMsg("");
    if (!body.trim() && !imgFile) { setMsg("画像かテキスト、どちらかを入れてください"); return; }
    setPosting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      let image_path = null;
      if (imgFile) {
        const blob = await compressImage(imgFile, 1000);
        image_path = `${user.id}/${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage.from("posts").upload(image_path, blob, { contentType: "image/jpeg" });
        if (upErr) throw upErr;
      }
      const { error } = await supabase.from("posts").insert({ user_id: user.id, body: body.trim(), image_path });
      if (error) throw error;

      router.push("/");
      router.refresh();
    } catch (err) {
      setMsg("投稿できませんでした：" + err.message);
      setPosting(false);
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
      <h1 className="logo" style={{ fontSize: 22 }}>{[..."いまをシェア"].map((c, i) => (
        <span key={i} style={{ "--i": i }}>{c === " " ? "\u00A0" : c}</span>
      ))}</h1>

      <form onSubmit={submitPost} className="card">
        {imgPreview && (
          <div style={{ marginBottom: 10 }}>
            <img src={imgPreview} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 14 }} />
            <button type="button" className="ghost btn" style={{ marginTop: 6, width: "auto", padding: "6px 14px" }} onClick={clearImage}>画像をはずす</button>
          </div>
        )}
        <div className="field">
          <textarea rows={4} maxLength={140} placeholder="いまなにしてる？(画像だけでもOK)" value={body} onChange={(e) => setBody(e.target.value)} autoFocus />
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} style={{ display: "none" }} id="pf" />
          <button type="button" className="ghost btn" style={{ width: "auto", padding: "10px 16px" }} onClick={() => fileRef.current.click()}>画像を選ぶ</button>
          <span style={{ flex: 1 }} />
          <button
          className="btn"
          style={{ width: "100%", padding: "15px 24px", fontSize: 16, marginTop: 12 }}
          type="submit"
          disabled={posting}
        >
          {posting ? "投稿中…" : "投稿する"}
        </button>
        </div>
        {msg && <div className="err">{msg}</div>}
      </form>
    </div>
  );
}