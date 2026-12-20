"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";

const HeartIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z" /></svg>
);
const ChatIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z" /></svg>
);
const UserPlusIcon = () => (
  <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4" /><path d="M2 21c1-4.5 5-6 7-6s6 1.5 7 6" /><path d="M19 8v6M22 11h-6" /></svg>
);
const BellIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8z" /><path d="M10 21a2 2 0 004 0" /></svg>
);

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "たった今";
  if (min < 60) return `${min}分前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}時間前`;
  return `${Math.floor(h / 24)}日前`;
}

export default function Notifications() {
  const [items, setItems] = useState(null);
  const router = useRouter();
  const supabase = createClient();

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    const { data } = await supabase
      .from("notifications")
      .select("id, type, message, read, created_at, post_id, actor:profiles!notifications_actor_id_fkey(name, handle, avatar_url), post:posts(body, image_url)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    setItems(data ?? []);

    const unreadIds = (data ?? []).filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await supabase.from("notifications").update({ read: true }).in("id", unreadIds);
    }
  }

  useEffect(() => { load(); }, []);

  function goTo(n) {
    if (n.type === "follow" && n.actor) router.push(`/u/${n.actor.handle}`);
    else if (n.actor) router.push(`/u/${n.actor.handle}`);
  }

  if (items === null) return <div className="wrap">読み込み中…</div>;

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
      <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 16 }}>通知</h1>

      {items.length === 0 && (
        <div className="card" style={{ textAlign: "center", color: "var(--sub)" }}>まだ通知はありません。</div>
      )}

      {items.map((n) => (
        <div
          key={n.id}
          className="card"
          style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 12, cursor: n.type !== "system" ? "pointer" : "default" }}
          onClick={() => n.type !== "system" && goTo(n)}
        >
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--cl)", display: "grid", placeItems: "center", color: "var(--cd)", flex: "none" }}>
            {n.type === "like" && <HeartIcon />}
            {n.type === "comment" && <ChatIcon />}
            {n.type === "follow" && <UserPlusIcon />}
            {n.type === "system" && <BellIcon />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            {n.type === "system" ? (
              <div style={{ fontSize: 14 }}>{n.message}</div>
            ) : (
              <div style={{ fontSize: 14 }}>
                <b>{n.actor?.name ?? "誰か"}</b>
                {n.type === "like" && "さんが、あなたの投稿にいいねしました"}
                {n.type === "comment" && "さんが、あなたの投稿にコメントしました"}
                {n.type === "follow" && "さんが、あなたをフォローしました"}
              </div>
            )}
            <div style={{ fontSize: 12, color: "var(--sub)", marginTop: 2 }}>{timeAgo(n.created_at)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}