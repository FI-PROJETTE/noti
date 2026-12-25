"use client";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { createClient } from "../lib/supabase-browser";
import { compressImage } from "../lib/compress";
import { uploadToImageKit } from "../lib/imagekit-upload";
import { TERMS_TEXT, PRIVACY_TEXT } from "./legal-content";
import { encodeToMp3Mono } from "../lib/audio-encode";
import { useRouter } from "next/navigation";

let navReady = false;
let navStyle = { left: 0, width: 0 };
let navReady2 = false;
let navStyle2 = { left: 0, width: 0 };

export default function Chrome({ children }) {
  const [modal, setModal] = useState(null);
  const [closing, setClosing] = useState(false);
  const pathname = usePathname();
  const activeKey = pathname.startsWith("/u/") ? "/me" : pathname;
  const isHomeGroup = activeKey === "/" || activeKey === "/hello" || activeKey === "/chat";

  function closeModal() {
    setClosing(true);
    setTimeout(() => {
      setModal(null);
      setClosing(false);
    }, 300);
  }
  const hideChrome = pathname === "/login" || pathname === "/signup" || pathname.startsWith("/reset-password");

  if (hideChrome) return <>{children}</>;

  return (
    <>
      {children}

      <footer style={{ maxWidth: 600, margin: "40px auto 130px", padding: "0 16px", textAlign: "center", fontSize: 13, color: "var(--sub)" }}>
        <div style={{ fontWeight: 700, color: "var(--c)" }}>noti by F.I PROJETTE</div>
        <div style={{ marginTop: 6 }}>
          <button onClick={() => setModal("terms")} style={{ color: "var(--cd)", textDecoration: "underline", margin: "0 8px" }}>利用規約</button>
          <button onClick={() => setModal("privacy")} style={{ color: "var(--cd)", textDecoration: "underline", margin: "0 8px" }}>プライバシーポリシー</button>
        </div>
      </footer>

      {/* ナビバーは中央固定のまま */}
      <div
        style={{
          position: "fixed",
          bottom: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 40,
        }}
      >
        <NavBar pathname={pathname} />
      </div>

      {/* ＋ボタンは独立して固定し、ルートに応じて上下左右にスライド */}
      <button
        className={`fab${!isHomeGroup ? " docked" : ""}`}
        onClick={() => setModal("post")}
        aria-label="投稿する"
      >
        ＋
      </button>

      {modal && (
        <div className={`ov${closing ? " closing" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className={`sheet${closing ? " closing" : ""}`}>
            {modal === "terms" && <LegalView text={TERMS_TEXT} onClose={closeModal} />}
            {modal === "privacy" && <LegalView text={PRIVACY_TEXT} onClose={closeModal} />}
            {modal === "post" && <PostForm onDone={() => { setModal(null); location.reload(); }} onClose={closeModal} />}
          </div>
        </div>
      )}
    </>
  );
}

function NavBar({ pathname }) {
  const homeRef = useRef();
  const helloRef = useRef();
  const chatRef = useRef();
  const searchRef = useRef();
  const notifRef = useRef();
  const meRef = useRef();
  const [style, setStyle] = useState(navStyle);
  const [squish, setSquish] = useState(false);
  const [style2, setStyle2] = useState(navStyle2);
  const [squish2, setSquish2] = useState(false);
  const [unread, setUnread] = useState(0);
  const supabase = createClient();

  const activeKey = pathname.startsWith("/u/") ? "/me" : pathname;
  const isHomeGroup = activeKey === "/" || activeKey === "/hello" || activeKey === "/chat";

  useEffect(() => {
    const map = { "/": homeRef, "/hello": helloRef, "/chat": chatRef };
    const el = map[activeKey]?.current;
    if (!el) return;

    const next = { left: el.offsetLeft, width: el.offsetWidth };
    const moved = navStyle.left !== next.left || navStyle.width !== next.width;
    navStyle = next;
    setStyle(next);

    if (!navReady) {
      navReady = true;
    } else if (moved) {
      setSquish(true);
      const t = setTimeout(() => setSquish(false), 380);
      return () => clearTimeout(t);
    }
  }, [activeKey, isHomeGroup]);
    useEffect(() => {
    const map2 = { "/search": searchRef, "/notifications": notifRef, "/me": meRef };
    const el = map2[activeKey]?.current;
    if (!el) return;

    const next = { left: el.offsetLeft, width: el.offsetWidth };
    const moved = navStyle2.left !== next.left || navStyle2.width !== next.width;
    navStyle2 = next;
    setStyle2(next);

    if (!navReady2) {
      navReady2 = true;
    } else if (moved) {
      setSquish2(true);
      const t = setTimeout(() => setSquish2(false), 380);
      return () => clearTimeout(t);
    }
  }, [activeKey]);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("read", false);
      if (!cancelled) setUnread(count ?? 0);
    }
    check();
    const interval = setInterval(check, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [pathname]);

  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <nav className="navbar">
        {isHomeGroup && <div className={`glass-pill${squish ? " squish" : ""}`} style={style} />}
        <Link ref={homeRef} href="/" className={activeKey === "/" ? "active" : ""}>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>
          <span className="nav-label">ホーム</span>
        </Link>
        <Link ref={helloRef} href="/hello" className={`extra-tab${isHomeGroup ? " show" : ""}${activeKey === "/hello" ? " active" : ""}`}>
          <span className="hello-dots"><i /><i /><i /></span>
          <span className="nav-label">ハロー</span>
        </Link>
        <Link ref={chatRef} href="/chat" className={`extra-tab${isHomeGroup ? " show" : ""}${activeKey === "/chat" ? " active" : ""}`}>
          <span className="chat-dots"><i /><i /><i /><i /><i /></span>
          <span className="nav-label">リアルタイム</span>
        </Link>
      </nav>

      <nav className="navbar">
        {!isHomeGroup && <div className={`glass-pill${squish2 ? " squish" : ""}`} style={style2} />}
        <Link ref={searchRef} href="/search" className={activeKey === "/search" ? "active" : ""}>
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <span className="nav-label">検索</span>
        </Link>
        <Link ref={notifRef} href="/notifications" className={activeKey === "/notifications" ? "active" : ""} style={{ position: "relative" }}>
          <svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8z" /><path d="M10 21a2 2 0 004 0" /></svg>
          <span className="nav-label">通知</span>
          {unread > 0 && (
            <span style={{ position: "absolute", top: 4, right: 4, width: 8, height: 8, borderRadius: "50%", background: "var(--heart)" }} />
          )}
        </Link>
        <Link ref={meRef} href="/me" className={activeKey === "/me" ? "active" : ""}>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 15-5 16 0" /></svg>
          <span className="nav-label">プロフィール</span>
        </Link>
      </nav>
    </div>
  );
}

function LegalView({ text, onClose }) {
  return (
    <div>
      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.9 }}>{text}</div>
      <button className="btn" style={{ marginTop: 16 }} onClick={onClose}>閉じる</button>
    </div>
  );
}

function PostForm({ onDone, onClose }) {
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const fileRef = useRef();
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const supabase = createClient();

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  function pickImage(e) {
    const f = e.target.files[0]; if (!f) return;
    setImgFile(f); setImgPreview(URL.createObjectURL(f));
  }
  function clearImage() {
    setImgFile(null); setImgPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function startRecording() {
    setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= 30) { stopRecording(); return 30; }
          return s + 1;
        });
      }, 1000);
    } catch (err) {
      setMsg("マイクを使用できませんでした。権限を確認してください。");
    }
  }

  function stopRecording() {
    clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  function clearAudio() {
    setRecordedBlob(null);
    setRecordedUrl(null);
    setSeconds(0);
  }

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (!body.trim() && !imgFile && !recordedBlob) {
      setMsg("画像・音声・テキストのいずれかを入れてください");
      return;
    }
    setPosting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { location.href = "/login"; return; }

      let image_path = null, image_url = null;
      if (imgFile) {
        const blob = await compressImage(imgFile, 1000);
        const uploaded = await uploadToImageKit(blob, `${Date.now()}.jpg`, `/posts/${user.id}`);
        image_path = uploaded.fileId;
        image_url = uploaded.url;
      }

      let audio_path = null, audio_url = null, audio_duration = null;
      if (recordedBlob) {
        const mp3Blob = await encodeToMp3Mono(recordedBlob);
        const uploaded = await uploadToImageKit(mp3Blob, `${Date.now()}.mp3`, `/audio/${user.id}`);
        audio_path = uploaded.fileId;
        audio_url = uploaded.url;
        audio_duration = seconds;
      }

      const { error } = await supabase.from("posts").insert({
        user_id: user.id, body: body.trim(), image_path, image_url, audio_path, audio_url, audio_duration,
      });
      if (error) throw error;
      onDone();
    } catch (err) {
      setMsg("投稿できませんでした：" + err.message);
      setPosting(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>いまをシェア</p>

      {imgPreview && (
        <div style={{ marginBottom: 10 }}>
          <img src={imgPreview} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 14 }} alt="プレビュー" />
          <button type="button" className="ghost btn" style={{ marginTop: 6, width: "auto", padding: "6px 14px" }} onClick={clearImage}>画像をはずす</button>
        </div>
      )}

      {recordedUrl && (
        <div className="card" style={{ marginBottom: 10, padding: 12 }}>
          <audio controls src={recordedUrl} style={{ width: "100%" }} />
          <button type="button" className="ghost btn" style={{ marginTop: 6, width: "auto", padding: "6px 14px" }} onClick={clearAudio}>音声をはずす</button>
        </div>
      )}

      <div className="field">
        <textarea rows={3} maxLength={300} placeholder="いまなにしてる？(画像・音声だけでもOK)" value={body} onChange={(e) => setBody(e.target.value)} autoFocus />
      </div>

      <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} style={{ display: "none" }} />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="ghost btn" style={{ width: "auto", padding: "10px 16px" }} onClick={() => fileRef.current.click()}>画像を選ぶ</button>

        {!recordedUrl && (
          <button
            type="button"
            className={`ghost btn rec-btn${recording ? " recording" : ""}`}
            style={{ width: "auto", padding: "10px 16px" }}
            onClick={recording ? stopRecording : startRecording}
          >
            {recording ? (
              <><span className="rec-dot" />録音中… {seconds}/30秒（タップで停止）</>
            ) : (
              "録音する"
            )}
          </button>
        )}

        <span style={{ flex: 1 }} />
        <button type="button" className="ghost btn" style={{ width: "auto", padding: "10px 16px" }} onClick={onClose}>やめる</button>
      </div>

      <button
        className="btn"
        style={{ width: "100%", padding: "15px 24px", fontSize: 16, marginTop: 12 }}
        type="submit"
        disabled={posting}
      >
        {posting ? "投稿中…" : "投稿する"}
      </button>

      {msg && <div className="err">{msg}</div>}
    </form>
  );
}