"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "../../../lib/supabase-browser";
import { compressImage } from "../../../lib/compress";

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

export default function ProfilePage() {
  const { handle } = useParams();
  const [myId, setMyId] = useState(null);
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [following, setFollowing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [openComments, setOpenComments] = useState(new Set());
  const [drafts, setDrafts] = useState({});
  const [popId, setPopId] = useState(null);
  const router = useRouter();
  const supabase = createClient();

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    setMyId(user.id);

    const { data: p } = await supabase.from("profiles").select("*").eq("handle", handle).single();
    if (!p) { setProfile(false); return; }
    setProfile(p);
    setName(p.name); setBio(p.bio ?? "");

    if (p.id !== user.id) {
      const { data: f } = await supabase.from("follows").select("*").eq("follower_id", user.id).eq("followee_id", p.id).maybeSingle();
      setFollowing(!!f);
    }

    const { data: ps } = await supabase
      .from("posts")
      .select("id, body, image_path, created_at, user_id, likes(user_id), comments(id, body, user_id, created_at, profiles!comments_user_id_fkey(name, handle))")
      .eq("user_id", p.id)
      .order("created_at", { ascending: false });
    setPosts(ps ?? []);
  }

  useEffect(() => { load(); }, [handle]);

  async function toggleFollow() {
    if (following) {
      await supabase.from("follows").delete().eq("follower_id", myId).eq("followee_id", profile.id);
    } else {
      await supabase.from("follows").insert({ follower_id: myId, followee_id: profile.id });
    }
    setFollowing(!following);
  }

  async function saveProfile() {
    setMsg(""); setSaving(true);
    try {
      let avatar_path = profile.avatar_path, banner_path = profile.banner_path;
      if (avatarFile) {
        const blob = await compressImage(avatarFile, 300);
        avatar_path = `${myId}/avatar-${Date.now()}.jpg`;
        const { error } = await supabase.storage.from("avatars").upload(avatar_path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
      }
      if (bannerFile) {
        const blob = await compressImage(bannerFile, 900);
        banner_path = `${myId}/banner-${Date.now()}.jpg`;
        const { error } = await supabase.storage.from("banners").upload(banner_path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
      }
      const { error } = await supabase.from("profiles").update({
        name: name.trim(), bio: bio.trim(), avatar_path, banner_path,
      }).eq("id", myId);
      if (error) throw error;
      setEditing(false);
      setAvatarFile(null); setBannerFile(null);
      await load();
    } catch (err) {
      setMsg("保存できませんでした：" + err.message);
    }
    setSaving(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function handleDelete() {
    if (!confirm("退会すると、投稿・コメント・いいねがすべて削除されます。この操作は取り消せません。本当に退会しますか？")) return;
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`,
      { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }
    );
    if (res.ok) {
      await supabase.auth.signOut();
      router.push("/login");
    } else {
      alert("退会処理に失敗しました。時間をおいて、もう一度お試しください。");
    }
  }

  function toggleComments(id) {
    const next = new Set(openComments);
    next.has(id) ? next.delete(id) : next.add(id);
    setOpenComments(next);
  }
  async function sendComment(postId) {
    const text = (drafts[postId] ?? "").trim();
    if (!text) return;
    await supabase.from("comments").insert({ post_id: postId, user_id: myId, body: text });
    setDrafts({ ...drafts, [postId]: "" });
    load();
  }
  async function deleteComment(commentId) {
    await supabase.from("comments").delete().eq("id", commentId);
    load();
  }
  async function toggleLike(post) {
    const liked = post.likes.some((l) => l.user_id === myId);
    if (liked) {
      await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", myId);
    } else {
      await supabase.from("likes").insert({ post_id: post.id, user_id: myId });
      setPopId(post.id);
    }
    load();
  }
  async function reportPost(post) {
    if (!confirm("この投稿を通報しますか？\n管理者にメールで通知されます。")) return;
    const { error } = await supabase.from("reports").insert({ post_id: post.id, reporter_id: myId });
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

  if (profile === null) return <div className="wrap">読み込み中…</div>;
  if (profile === false) return <div className="wrap">このユーザーは見つかりませんでした。</div>;

  const isMe = profile.id === myId;

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
      {profile.banner_path
        ? <img className="ban" src={imgUrl("banners", profile.banner_path)} style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 22 }} />
        : <div className="ban" style={{ width: "100%", height: 150, background: "var(--cl)", borderRadius: 22 }} />}

      {profile.avatar_path
        ? <img className="pav" src={imgUrl("avatars", profile.avatar_path)} style={{ width: 92, height: 92, borderRadius: "50%", objectFit: "cover", border: "4px solid var(--bg)", marginTop: -46, marginLeft: 16 }} />
        : <div className="pav" style={{ width: 92, height: 92, borderRadius: "50%", background: "var(--cl)", border: "4px solid var(--bg)", marginTop: -46, marginLeft: 16 }} />}

      <div style={{ display: "flex", alignItems: "flex-start", marginTop: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 20 }}>{profile.name}</div>
          <div style={{ color: "var(--sub)" }}>@{profile.handle}</div>
        </div>
        {isMe
          ? <button className="btn ghost" style={{ width: "auto", padding: "8px 16px" }} onClick={() => setEditing(!editing)}>編集</button>
          : <button className={following ? "btn ghost" : "btn"} style={{ width: "auto", padding: "8px 16px" }} onClick={toggleFollow}>{following ? "フォロー中" : "フォロー"}</button>}
      </div>

      {!editing && <p style={{ marginTop: 8 }}>{profile.bio}</p>}

      {editing && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="field">
            <input maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="アカウント名" />
          </div>
          <div className="field">
            <textarea maxLength={100} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="自己紹介" />
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
            <label className="btn ghost" style={{ width: "auto", padding: "8px 16px", textAlign: "center" }}>
              プロフィール画像<input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => setAvatarFile(e.target.files[0])} />
            </label>
            <label className="btn ghost" style={{ width: "auto", padding: "8px 16px", textAlign: "center" }}>
              背景画像<input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => setBannerFile(e.target.files[0])} />
            </label>
          </div>
          <button className="btn" onClick={saveProfile} disabled={saving}>{saving ? "保存中…" : "保存する"}</button>
          <div className="err">{msg}</div>
        </div>
      )}

      {isMe && (
        <div style={{ display: "flex", gap: 10, margin: "14px 0" }}>
          <button className="btn ghost" style={{ width: "auto", padding: "8px 16px" }} onClick={handleLogout}>ログアウト</button>
          <button className="btn ghost" style={{ width: "auto", padding: "8px 16px", color: "var(--heart)" }} onClick={handleDelete}>退会</button>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        {posts.length === 0 && <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>まだ投稿がありません。</div>}
        {posts.map((p) => {
          const liked = p.likes.some((l) => l.user_id === myId);
          const opened = openComments.has(p.id);
          return (
            <div key={p.id} className="card" style={{ marginBottom: 14 }}>
              {p.image_path && <img src={imgUrl("posts", p.image_path)} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 14, marginBottom: 6 }} />}
              {p.body && <p style={{ margin: "4px 0", whiteSpace: "pre-wrap" }}>{p.body}</p>}
              <div style={{ fontSize: 12, color: "var(--sub)", margin: "6px 0" }}>{timeLeft(p.created_at)}</div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button
                  className={`ab${liked ? " on" : ""}${popId === p.id && liked ? " pop" : ""}`}
                  onClick={() => toggleLike(p)}
                >
                  <HeartIcon /> {p.likes.length}
                </button>
                <button className="ab" onClick={() => toggleComments(p.id)}>
                  <ChatIcon /> {p.comments.length}
                </button>
                <span style={{ flex: 1 }} />
                {!isMe && (
                  <button className="ab" onClick={() => reportPost(p)}>
                    <FlagIcon />
                  </button>
                )}
              </div>

              {opened && (
                <div style={{ background: "var(--cl)", borderRadius: 16, padding: 10, marginTop: 8 }}>
                  {p.comments.length === 0 && <div style={{ color: "var(--sub)", fontSize: 13, padding: 4 }}>まだコメントはありません</div>}
                  {p.comments.map((c) => {
                    const canDelete = c.user_id === myId || isMe;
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