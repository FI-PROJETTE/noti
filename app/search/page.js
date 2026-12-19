"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";
import { getCached, setCached } from "../../lib/pageCache";

export default function SearchPage() {
  const [userId, setUserId] = useState(null);
  const [q, setQ] = useState("");
  const [users, setUsers] = useState(() => getCached("search:") ?? []);
  const [following, setFollowing] = useState(new Set());
  const router = useRouter();
  const supabase = createClient();

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) { router.push("/login"); return; }
    setUserId(user.id);

    const { data: f } = await supabase.from("follows").select("followee_id").eq("follower_id", user.id);
    setFollowing(new Set((f ?? []).map((x) => x.followee_id)));

    let query = supabase.from("profiles").select("id, name, handle, avatar_path, avatar_url").neq("id", user.id);
    const term = q.trim().replace(/^@/, "");
    if (term) query = query.or(`name.ilike.%${term}%,handle.ilike.%${term}%`);
    const { data } = await query.limit(30);
    setCached(`search:${term}`, data ?? []);
    setUsers(data ?? []);
  }

  useEffect(() => {
    const term = q.trim().replace(/^@/, "");
    const cached = getCached(`search:${term}`);
    if (cached !== undefined) setUsers(cached);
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

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
      <div className="field">
        <input placeholder="名前か @バンドルID で探す" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {users.length === 0 && (
        <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>見つかりませんでした。</div>
      )}

      {users.map((u) => (
        <div key={u.id} className="card" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 10 }}>
          <div onClick={() => router.push(`/u/${u.handle}`)} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, cursor: "pointer" }}>
            {u.avatar_url
              ? <img src={u.avatar_url} style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }} />
              : <div style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--cl)" }} />}
            <div>
              <div style={{ fontWeight: 700 }}>{u.name}</div>
              <div style={{ fontSize: 13, color: "var(--sub)" }}>@{u.handle}</div>
            </div>
          </div>
          <button
            className={following.has(u.id) ? "btn ghost" : "btn"}
            style={{ width: "auto", padding: "8px 16px" }}
            onClick={() => toggleFollow(u.id)}
          >
            {following.has(u.id) ? "フォロー中" : "フォロー"}
          </button>
        </div>
      ))}
    </div>
  );
}