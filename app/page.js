"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-browser";

function timeLeft(createdAt) {
  const ms = 7 * 24 * 60 * 60 * 1000 - (Date.now() - new Date(createdAt).getTime());
  const h = Math.ceil(ms / 3600000);
  if (h <= 0) return "まもなく消えます";
  return h >= 24 ? `あと${Math.ceil(h / 24)}日で消えます` : `あと${h}時間で消えます`;
}

const HeartIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z" /></svg>
);
const ChatIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z" /></svg>
);
const FlagIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h13l-2 4 2 4H5" /></svg>
);

export default function Home() {
  const [userId, setUserId] = useState(null);
  const [posts, setPosts] = useState(null);
  const [openComments, setOpenComments] = useState(new Set());
  const [drafts, setDrafts] = useState({});
  const [popId, setPopId] = useState(null);
  const router = useRouter();
  const supabase = createClient();

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    setUserId(user.id);

    const { data: follows } = await supabase.from("follows").select("followee_id").eq("follower_id", user.id);
    const ids = [user.id, ...(follows ?? []).map((f) => f.followee_id)];

    const { data, error } = await supabase
      .from("posts")
      .select("id, body, image_path, created_at, user_id, profiles!posts_user_id_fkey(name, handle, avatar_path), likes(user_id), comments(id, body, user_id, created_at, profiles!comments_user_id_fkey(name, handle))")
      .in("user_id", ids)
      .order("created_at", { ascending: false });

    if (error) { console.error(error); setPosts([]); return; }
    setPosts(data);
  }

  useEffect(() => { load(); }, []);

  async function toggleLike(post) {
    const liked = post.likes.some((l) => l.user_id === userId);
    if (liked) {
      await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", userId);
    } else {
      await supabase.from("likes").insert({ post_id: post.id, user_id: userId });
      setPopId(post.id);
    }
    load();
  }

  function toggleComments(id) {
    const next = new Set(openComments);
    next.has(id) ? next.delete(id) : next.add(id);
    setOpenComments(next);
  }

  async function sendComment(postId) {
    const text = (drafts[postId] ?? "").trim();
    if (!text) return;
    await supabase.from("comments").insert({ post_id: postId, user_id: userId, body: text });
    setDrafts({ ...drafts, [postId]: "" });
    load();
  }

  async function deleteComment(commentId) {
    await supabase.from("comments").delete().eq("id", commentId);
    load();
  }

  async function reportPost(post) {
    if (!confirm("この投稿を通報しますか？\n管理者にメールで通知されます。")) return;
    const { error } = await supabase.from("reports").insert({ post_id: post.id, reporter_id: userId });
    if (error) {
      if (error.code === "23505") alert("この投稿はすでに通報済みです。");
      else if (error.message.includes("too many")) alert("短時間に通報できるのは3件までです。少し待ってください。");
      else alert("通報できませんでした。");
      return;
    }
    alert("通報を受け付けました。");
  }

  function imgUrl(bucket, path) {
    if (!path) return null;
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  if (posts === null) return <div className="wrap">読み込み中…</div>;

  return (
    <div>
      <div className="topbar">
        <h1 className="logo" style={{ fontSize: 22, maxWidth: 600, margin: "0 auto" }}>{[..."noti Beta"].map((c, i) => (
          <span key={i} style={{ "--i": i }}>{c === " " ? "\u00A0" : c}</span>
        ))}</h1>
      </div>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 16px" }}>

      {posts.length === 0 && (
        <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>
          まだ表示できる投稿がありません。フォローすると、ここに表示されます。
        </div>
      )}

      {posts.map((p) => {
        const liked = p.likes.some((l) => l.user_id === userId);
        const isMine = p.user_id === userId;
        const opened = openComments.has(p.id);
        return (
          <div key={p.id} className="card" style={{ marginBottom: 14 }}>
            <div onClick={() => router.push(`/u/${p.profiles.handle}`)} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
              {p.profiles.avatar_path
                ? <img src={imgUrl("avatars", p.profiles.avatar_path)} style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                : <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--cl)" }} />}
              <div>
                <div style={{ fontWeight: 700 }}>{p.profiles.name}</div>
                <div style={{ fontSize: 13, color: "var(--sub)" }}>@{p.profiles.handle}</div>
              </div>
            </div>
            {p.image_path && <img src={imgUrl("posts", p.image_path)} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 14, margin: "10px 0 6px" }} />}
            {p.body && <p style={{ margin: "4px 0", whiteSpace: "pre-wrap" }}>{p.body}</p>}
            <div style={{ fontSize: 12, color: "var(--sub)", margin: "6px 0" }}>{timeLeft(p.created_at)}</div>
            <div style={{ display: "flex", gap: 4, alignItems: "center", position: "relative" }}>
              <button
                className={`ab${liked ? " on" : ""}${popId === p.id && liked ? " pop" : ""}`}
                onClick={(e) => { toggleLike(p); if (!liked) { burst(e.currentTarget); } }}
              >
                <HeartIcon /> {p.likes.length}
              </button>
              <button className="ab" onClick={() => toggleComments(p.id)}>
                <ChatIcon /> {p.comments.length}
              </button>
              <span style={{ flex: 1 }} />
              {!isMine && (
                <button className="ab" onClick={() => reportPost(p)}>
                  <FlagIcon />
                </button>
              )}
            </div>

            {opened && (
              <div style={{ background: "var(--cl)", borderRadius: 16, padding: 10, marginTop: 8 }}>
                {p.comments.length === 0 && <div style={{ color: "var(--sub)", fontSize: 13, padding: 4 }}>まだコメントはありません</div>}
                {p.comments.map((c) => {
                  const canDelete = c.user_id === userId || isMine;
                  return (
                    <div key={c.id} style={{ display: "flex", gap: 8, padding: "6px 0", fontSize: 14 }}>
                      <div style={{ flex: 1 }}>
                        <b style={{ fontSize: 13 }}>{c.profiles?.name}</b>{" "}
                        <small style={{ color: "var(--sub)" }}>@{c.profiles?.handle}</small>
                        <div>{c.body}</div>
                      </div>
                      {canDelete && <button onClick={() => deleteComment(c.id)} style={{ fontSize: 12, color: "var(--sub)" }}>削除</button>}
                    </div>
                  );
                })}
                <div className="c-row">
                  <input
                    maxLength={80}
                    placeholder="コメントを書く"
                    value={drafts[p.id] ?? ""}
                    onChange={(e) => setDrafts({ ...drafts, [p.id]: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter") sendComment(p.id); }}
                  />
                  <button className="btn" onClick={() => sendComment(p.id)}>送る</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}

function burst(el) {
  const rect = el.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("div");
    s.className = "sp";
    const angle = (i / 8) * Math.PI * 2;
    s.style.left = `${rect.left + 14}px`;
    s.style.top = `${rect.top + rect.height / 2}px`;
    s.style.setProperty("--x", `${Math.cos(angle) * 28}px`);
    s.style.setProperty("--y", `${Math.sin(angle) * 28}px`);
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 650);
  }
}