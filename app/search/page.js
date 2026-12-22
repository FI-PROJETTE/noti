"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";
import { getCached, setCached } from "../../lib/pageCache";

export default function SearchPage() {
  const [userId, setUserId] = useState(null);
  const [q, setQ] = useState("");
  const [users, setUsers] = useState(() => getCached("search:") ?? []);
  const [posts, setPosts] = useState(() => getCached("search-posts:") ?? []);
  const [following, setFollowing] = useState(new Set());
  const [tab, setTab] = useState("users"); // スマホ用: "users" | "posts"
  const router = useRouter();
  const supabase = createClient();

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) { router.push("/login"); return; }
    setUserId(user.id);

    const { data: f } = await supabase.from("follows").select("followee_id").eq("follower_id", user.id);
    setFollowing(new Set((f ?? []).map((x) => x.followee_id)));

    const term = q.trim().replace(/^@/, "");

    let userQuery = supabase.from("profiles").select("id, name, handle, avatar_path, avatar_url").neq("id", user.id);
    if (term) userQuery = userQuery.or(`name.ilike.%${term}%,handle.ilike.%${term}%`);
    const { data: userData } = await userQuery.limit(30);
    setCached(`search:${term}`, userData ?? []);
    setUsers(userData ?? []);

    // 投稿の検索（本文に一致するもの。7日以内はRLSが自動で絞る）
    let postQuery = supabase
      .from("posts")
      .select("id, body, image_url, created_at, user_id, profiles!posts_user_id_fkey(name, handle)")
      .order("created_at", { ascending: false })
      .limit(60);
    if (term) postQuery = postQuery.ilike("body", `%${term}%`);
    const { data: postData } = await postQuery;
    setCached(`search-posts:${term}`, postData ?? []);
    setPosts(postData ?? []);
  }

  useEffect(() => {
    const term = q.trim().replace(/^@/, "");
    const cachedUsers = getCached(`search:${term}`);
    const cachedPosts = getCached(`search-posts:${term}`);
    if (cachedUsers !== undefined) setUsers(cachedUsers);
    if (cachedPosts !== undefined) setPosts(cachedPosts);
    load();
  }, [q]);

  async function toggleFollow(id) {
    if (following.has(id)) {
      await supabase.from("follows").delete().eq("follower_id", userId).eq("followee_id", id);
    } else {
      await supabase.from("follows").insert({ follower_id: userId, followee_id: id });
    }
    load();
  }

  const userList = (
    <div>
      {users.length === 0 && (
        <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>見つかりませんでした。</div>
      )}
      {users.map((u) => (
        <div key={u.id} className="card" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 10 }}>
          <div onClick={() => router.push(`/u/${u.handle}`)} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, cursor: "pointer", minWidth: 0 }}>
            {u.avatar_url
              ? <img src={u.avatar_url} style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }} />
              : <div style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--cl)" }} />}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{u.name}</div>
              <div style={{ fontSize: 13, color: "var(--sub)" }}>@{u.handle}</div>
            </div>
          </div>
          <button
            className={following.has(u.id) ? "btn ghost" : "btn"}
            style={{ width: "auto", padding: "8px 16px", flex: "none" }}
            onClick={() => toggleFollow(u.id)}
          >
            {following.has(u.id) ? "フォロー中" : "フォロー"}
          </button>
        </div>
      ))}
    </div>
  );

  const postGrid = (
    <div>
      {posts.length === 0 && (
        <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>投稿が見つかりませんでした。</div>
      )}
      {posts.length > 0 && (
        <div className="search-grid">
          {posts.map((p) => (
            <div key={p.id} onClick={() => router.push(`/u/${p.profiles.handle}?post=${p.id}`)}>
              {p.image_url ? (
                <img className="search-post-thumb" src={p.image_url} loading="lazy" />
              ) : (
                <div className="search-post-thumb card" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 8, fontSize: 12, color: "var(--sub)", textAlign: "center" }}>
                  {p.body?.slice(0, 40) || "(本文なし)"}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <div className="field">
        <input placeholder="名前・@バンドルID・投稿本文で探す" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="search-tabs">
        <button className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}>ユーザー</button>
        <button className={tab === "posts" ? "active" : ""} onClick={() => setTab("posts")}>投稿</button>
      </div>

      <div className="search-layout">
        <div className={`search-col${tab === "users" ? " show" : ""}`}>{userList}</div>
        <div className={`search-col${tab === "posts" ? " show" : ""}`}>{postGrid}</div>
      </div>
    </div>
  );
}