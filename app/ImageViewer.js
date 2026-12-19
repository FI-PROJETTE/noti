"use client";
import { useState, useEffect, useRef } from "react";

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
  post, authorHandle, isOwn, isFollowing, currentUserId, originRect,
  onToggleFollow, onToggleLike, onSendComment, onDeleteComment, onClose,
}) {
  const [showComments, setShowComments] = useState(false);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [rect, setRect] = useState(originRect);
  const imgRef = useRef();

  useEffect(() => {
    const full = () => ({
      top: 0, left: 0, width: window.innerWidth, height: window.innerHeight, borderRadius: 0,
    });
    const id = requestAnimationFrame(() => {
      setRect(full());
      setOpen(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  function handleClose() {
    setClosing(true);
    setRect(originRect);
    setTimeout(onClose, 360);
  }

  if (!post) return null;
  const liked = post.likes.some((l) => l.user_id === currentUserId);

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

  const showChrome = open && !closing;

  return (
    <>
      <div className={`viewer-ov${showChrome ? " show" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
        <img
          ref={imgRef}
          className="viewer-img"
          src={post.image_url}
          alt=""
          style={{
            top: rect.top, left: rect.left, width: rect.width, height: rect.height,
            borderRadius: rect.borderRadius,
          }}
        />
      </div>

      {showChrome && (
        <>
          <button className="viewer-close" onClick={handleClose} aria-label="閉じる"><CloseIcon /></button>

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

          {!isOwn && (
            <button className={`follow-pill${isFollowing ? " active" : ""}`} onClick={onToggleFollow}>
              {isFollowing ? "フォロー中" : "フォロー"}
            </button>
          )}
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