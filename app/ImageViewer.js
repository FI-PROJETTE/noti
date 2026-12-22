"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AudioPlayer from "./AudioPlayer";

const HeartIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z" /></svg>
);
const ChatIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z" /></svg>
);
const ShareIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M12 3v13" /><path d="M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" /></svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

export default function ImageViewer({
  post, authorHandle, authorName, authorAvatarUrl, isOwn, currentUserId, originRect,
  onToggleLike, onSendComment, onDeleteComment, onClose,
}) {
  const [showComments, setShowComments] = useState(false);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [rect, setRect] = useState(originRect ?? { top: 0, left: 0, width: 0, height: 0, borderRadius: 14 });
  const router = useRouter();

  const hasImage = Boolean(post?.image_url);
  const hasAudio = Boolean(post?.audio_url);

  useEffect(() => {
    const full = { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight, borderRadius: 0 };
    if (originRect && hasImage) {
      const id = requestAnimationFrame(() => { setRect(full); setOpen(true); });
      return () => cancelAnimationFrame(id);
    }
    setRect(full);
    setOpen(true);
  }, [hasImage]);

  function handleClose() {
    setClosing(true);
    if (originRect && hasImage) {
      setRect(originRect);
    } else {
      const w = window.innerWidth, h = window.innerHeight;
      setRect({ top: h * 0.3, left: w * 0.3, width: w * 0.4, height: h * 0.4, borderRadius: 16 });
    }
    setTimeout(onClose, 360);
  }

  if (!post) return null;
  const liked = post.likes.some((l) => l.user_id === currentUserId);
  const isFullRect = rect.top === 0 && rect.left === 0 && rect.borderRadius === 0;
  const showChrome = open && !closing;

  async function share() {
    const url = `${location.origin}/u/${authorHandle}?post=${post.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: "noti", text: post.body || "", url }); } catch {}
    } else {
      try { await navigator.clipboard.writeText(url); alert("リンクをコピーしました"); } catch { alert(url); }
    }
  }

  function submitComment(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSendComment(text);
    setDraft("");
  }

  function goToAuthor() {
    router.push(`/u/${authorHandle}`);
  }

  return (
    <>
      <div
        className={`viewer-ov${showChrome ? " show" : ""}`}
        onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
      >
        {hasImage ? (
          <img
            className="viewer-img"
            src={post.image_url}
            alt=""
            style={{
              top: rect.top, left: rect.left, width: rect.width, height: rect.height,
              borderRadius: rect.borderRadius,
              objectFit: isFullRect ? "contain" : "cover",
              background: isFullRect ? "#000" : "transparent",
            }}
          />
        ) : hasAudio ? (
          <div
            className="viewer-audio"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(520px, calc(100% - 32px))",
              padding: "20px 18px",
              borderRadius: 22,
              background: "var(--card)",
              border: "1px solid var(--line)",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.35)",
            }}
          >
            <AudioPlayer src={post.audio_url} initialDuration={post.audio_duration || 0} />
          </div>
        ) : (
          <div
            className="viewer-body"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 560,
              width: "calc(100% - 32px)",
              maxHeight: "70vh",
              overflowY: "auto",
              padding: "24px 22px",
              borderRadius: 20,
              background: "rgba(24, 24, 27, 0.9)",
              color: "#fff",
              fontSize: 16,
              lineHeight: 1.75,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {post.body || "本文はありません"}
          </div>
        )}
      </div>

      {showChrome && (
        <>
          <button className="viewer-close" onClick={handleClose} aria-label="閉じる"><CloseIcon /></button>

          <div className="viewer-author" onClick={goToAuthor}>
            {authorAvatarUrl
              ? <img src={authorAvatarUrl} alt="" />
              : <div style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(255,255,255,.3)" }} />}
            <span>{authorName}</span>
          </div>

          <div className="island">
            <button className={liked ? "on" : ""} onClick={onToggleLike}>
              <HeartIcon /> {post.likes.length}
            </button>
            <button onClick={() => setShowComments(true)}>
              <ChatIcon /> {post.comments.length}
            </button>
            <button onClick={share}>
              <ShareIcon />
            </button>
          </div>
        </>
      )}

      {showComments && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setShowComments(false); }}>
          <div className="sheet">
            <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>コメント</p>
            {post.comments.length === 0 && <div style={{ color: "var(--sub)", fontSize: 13, padding: 4 }}>まだコメントはありません</div>}
            {post.comments.map((c) => {
              const canDelete = c.user_id === currentUserId || isOwn;
              return (
                <div key={c.id} style={{ display: "flex", gap: 8, padding: "6px 0", fontSize: 14 }}>
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 13 }}>{c.profiles?.name}</b>{" "}
                    <small style={{ color: "var(--sub)" }}>@{c.profiles?.handle}</small>
                    <div>{c.body}</div>
                  </div>
                  {canDelete && <button onClick={() => onDeleteComment(c.id)} style={{ fontSize: 12, color: "var(--sub)" }}>削除</button>}
                </div>
              );
            })}
            <form className="c-row" onSubmit={submitComment} style={{ marginTop: 10 }}>
              <input maxLength={80} placeholder="コメントを書く" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button className="btn" type="submit">送る</button>
            </form>
            <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setShowComments(false)}>閉じる</button>
          </div>
        </div>
      )}
    </>
  );
}