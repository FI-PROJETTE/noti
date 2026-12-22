"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-browser";
import { getCached, setCached } from "../lib/pageCache";
import ImageViewer from "./ImageViewer";
import AudioPlayer from "./AudioPlayer";
import PullToRefresh from "./PullToRefresh";
import Tutorial from "./Tutorial";

const PAGE_SIZE = 10;

function timeLeft(createdAt) {
  const ms = 7 * 24 * 60 * 60 * 1000 - (Date.now() - new Date(createdAt).getTime());
  const h = Math.ceil(ms / 3600000);
  if (h <= 0) return "まもなく消えます";
  return h >= 24 ? `あと${Math.ceil(h / 24)}日で消えます` : `あと${h}時間で消えます`;
}
function postedAt(createdAt) {
  const d = new Date(createdAt);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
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

const CACHE_KEY = "home-posts";

export default function Home() {
  const [userId, setUserId] = useState(null);
  const [followIds, setFollowIds] = useState([]);
  const [posts, setPosts] = useState(() => getCached(CACHE_KEY) ?? null);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [activeUsers, setActiveUsers] = useState(() => getCached("home-active") ?? []);
  const [openComments, setOpenComments] = useState(new Set());
  const [drafts, setDrafts] = useState({});
  const [popId, setPopId] = useState(null);
  const [viewerId, setViewerId] = useState(null);
  const [originRect, setOriginRect] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef(null);
  const router = useRouter();
  const supabase = createClient();
  const [showTutorial, setShowTutorial] = useState(false);

  async function loadPage(ids, offset) {
    const { data, error } = await supabase
      .from("posts")
      .select("id, body, image_path, image_url, audio_url, audio_duration, created_at, user_id, profiles!posts_user_id_fkey(name, handle, avatar_path, avatar_url), likes(user_id), comments(id, body, user_id, created_at, profiles!comments_user_id_fkey(name, handle))")
      .in("user_id", ids)
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) { console.error(error); return []; }
    return data;
  }

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) { router.push("/login"); return; }
    setUserId(user.id);

    const { data: myProfile } = await supabase.from("profiles").select("tutorial_seen").eq("id", user.id).single();
    if (myProfile && !myProfile.tutorial_seen) setShowTutorial(true);

    const { data: follows } = await supabase.from("follows").select("followee_id").eq("follower_id", user.id);
    const fIds = (follows ?? []).map((f) => f.followee_id);
    setFollowingIds(new Set(fIds));
    const ids = [user.id, ...fIds];
    setFollowIds(ids);

    const first = await loadPage(ids, 0);
    setCached(CACHE_KEY, first);
    setPosts(first);
    setHasMore(first.length === PAGE_SIZE);

    if (fIds.length > 0) {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: recentPosts } = await supabase
        .from("posts").select("user_id").in("user_id", fIds).gte("created_at", cutoff);
      const countMap = {};
      (recentPosts ?? []).forEach((p) => { countMap[p.user_id] = (countMap[p.user_id] ?? 0) + 1; });
      const { data: activeProfiles } = await supabase
        .from("profiles").select("id, name, handle, avatar_url").in("id", fIds);
      const sorted = (activeProfiles ?? [])
        .map((p) => ({ ...p, count: countMap[p.id] ?? 0 }))
        .filter((p) => p.count > 0)
        .sort((a, b) => b.count - a.count);
      setCached("home-active", sorted);
      setActiveUsers(sorted);
    } else {
      setActiveUsers([]);
    }
  }

  async function closeTutorial() {
    setShowTutorial(false);
    if (userId) {
      await supabase.from("profiles").update({ tutorial_seen: true }).eq("id", userId);
    }
  }

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || followIds.length === 0) return;
    setLoadingMore(true);
    const next = await loadPage(followIds, posts?.length ?? 0);
    setPosts((prev) => {
      const merged = [...(prev ?? []), ...next];
      setCached(CACHE_KEY, merged);
      return merged;
    });
    setHasMore(next.length === PAGE_SIZE);
    setLoadingMore(false);
  }, [followIds, posts, loadingMore, hasMore]);

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: "400px" }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [loadMore]);

  async function toggleLike(post) {
    const liked = post.likes.some((l) => l.user_id === userId);
    setPosts((prev) => prev.map((p) => {
      if (p.id !== post.id) return p;
      return { ...p, likes: liked ? p.likes.filter((l) => l.user_id !== userId) : [...p.likes, { user_id: userId }] };
    }));
    if (!liked) setPopId(post.id);
    const { error } = liked
      ? await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", userId)
      : await supabase.from("likes").insert({ post_id: post.id, user_id: userId });
    if (error) {
      setPosts((prev) => prev.map((p) => {
        if (p.id !== post.id) return p;
        return { ...p, likes: liked ? [...p.likes, { user_id: userId }] : p.likes.filter((l) => l.user_id !== userId) };
      }));
    }
  }

  async function toggleFollowAuthor(authorId) {
    const wasFollowing = followingIds.has(authorId);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      wasFollowing ? next.delete(authorId) : next.add(authorId);
      return next;
    });
    const { error } = wasFollowing
      ? await supabase.from("follows").delete().eq("follower_id", userId).eq("followee_id", authorId)
      : await supabase.from("follows").insert({ follower_id: userId, followee_id: authorId });
    if (error) {
      setFollowingIds((prev) => {
        const next = new Set(prev);
        wasFollowing ? next.add(authorId) : next.delete(authorId);
        return next;
      });
      alert("通信に失敗しました。もう一度お試しください。");
    } else {
      load();
    }
  }
  function toggleComments(id) {
    const next = new Set(openComments);
    next.has(id) ? next.delete(id) : next.add(id);
    setOpenComments(next);
  }
  async function sendComment(postId, text) {
    await supabase.from("comments").insert({ post_id: postId, user_id: userId, body: text });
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

  if (posts === null) return <div className="wrap">読み込み中…</div>;

  const viewerPost = viewerId ? posts.find((p) => p.id === viewerId) : null;

  return (
    <div>
      <PullToRefresh onRefresh={load} />
      <div className="topbar">
        <h1 className="logo" style={{ fontSize: 22, maxWidth: 600, margin: "0 auto" }}>{[..."noti Beta"].map((c, i) => (
          <span key={i} style={{ "--i": i }}>{c === " " ? "\u00A0" : c}</span>
        ))}</h1>
      </div>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 16px" }}>

        {activeUsers.length > 0 && (
          <div style={{ display: "flex", gap: 14, overflowX: "auto", padding: "4px 2px 16px", WebkitOverflowScrolling: "touch" }}>
            {activeUsers.map((u) => (
              <div
                key={u.id}
                onClick={() => router.push(`/u/${u.handle}`)}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", flex: "none", width: 82 }}
              >
                <div style={{ width: 72, height: 72, borderRadius: "50%", padding: 2, background: "linear-gradient(135deg, var(--c), var(--heart))" }}>
                  <div style={{ width: "100%", height: "100%", borderRadius: "50%", padding: 2, background: "var(--bg)" }}>
                    {u.avatar_url
                      ? <img src={u.avatar_url} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} loading="lazy" />
                      : <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "var(--cl)" }} />}
                  </div>
                </div>
                <div style={{ fontSize: 11, color: "var(--sub)", maxWidth: 76, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {u.name}
                </div>
              </div>
            ))}
          </div>
        )}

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
                {p.profiles.avatar_url
                  ? <img src={p.profiles.avatar_url} loading="lazy" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                  : <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--cl)" }} />}
                <div>
                  <div style={{ fontWeight: 700 }}>{p.profiles.name}</div>
                  <div style={{ fontSize: 13, color: "var(--sub)" }}>@{p.profiles.handle}</div>
                </div>
              </div>
              {p.image_url && (
                <img
                  src={p.image_url}
                  loading="lazy"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setOriginRect({ top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: 14 });
                    setViewerId(p.id);
                  }}
                  style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 14, margin: "10px 0 6px", cursor: "zoom-in" }}
                />
              )}
              {p.audio_url && (
                <AudioPlayer src={p.audio_url} initialDuration={p.audio_duration} />
              )}
              {p.body && <p style={{ margin: "4px 0", whiteSpace: "pre-wrap" }}>{p.body}</p>}
              <div style={{ fontSize: 12, color: "var(--sub)", margin: "6px 0", display: "flex", gap: 8 }}>
                <span>{postedAt(p.created_at)}</span>
                <span>・</span>
                <span>{timeLeft(p.created_at)}</span>
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button className={`ab${liked ? " on" : ""}${popId === p.id && liked ? " pop" : ""}`} onClick={() => toggleLike(p)}>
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
                      onKeyDown={(e) => { if (e.key === "Enter") { sendComment(p.id, drafts[p.id] ?? ""); setDrafts({ ...drafts, [p.id]: "" }); } }}
                    />
                    <button className="btn" onClick={() => { sendComment(p.id, drafts[p.id] ?? ""); setDrafts({ ...drafts, [p.id]: "" }); }}>送る</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {hasMore && (
          <div ref={sentinelRef} style={{ textAlign: "center", padding: 20, color: "var(--sub)", fontSize: 13 }}>
            {loadingMore ? "読み込み中…" : ""}
          </div>
        )}
      </div>

      {viewerPost && (
        <ImageViewer
          post={viewerPost}
          originRect={originRect}
          authorHandle={viewerPost.profiles.handle}
          authorName={viewerPost.profiles.name}
          authorAvatarUrl={viewerPost.profiles.avatar_url}
          isOwn={viewerPost.user_id === userId}
          currentUserId={userId}
          onToggleLike={() => toggleLike(viewerPost)}
          onSendComment={(text) => sendComment(viewerPost.id, text)}
          onDeleteComment={deleteComment}
          onClose={() => setViewerId(null)}
        />
      )}

      {showTutorial && <Tutorial onClose={closeTutorial} />}
    </div>
  );
}