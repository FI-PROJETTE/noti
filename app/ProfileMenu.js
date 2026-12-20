"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-browser";

const ChevronIcon = () => (
  <svg className="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg>
);
const MenuIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);

const SECTIONS = [
  {
    label: "データとプライバシー",
    items: [
      { key: "account", text: "アカウント情報" },
      { key: "profile", text: "プロフィール" },
    ],
  },
  {
    label: "規約",
    items: [
      { key: "terms", text: "利用規約" },
      { key: "privacy", text: "プライバシーポリシー" },
    ],
  },
  {
    label: "連絡",
    items: [{ key: "contact", text: "お問い合わせ" }],
  },
  {
    label: "その他",
    items: [
      { key: "about", text: "運営元情報" },
      { key: "version", text: "バージョン", trailing: "0.9 Beta" },
      { key: "recommend", text: "運営者おすすめサービス" },
    ],
  },
];

export default function ProfileMenu({ open, onClose, isMe }) {
  const [showLogoutChoice, setShowLogoutChoice] = useState(false);
  const [confirmKind, setConfirmKind] = useState(null); // "logout" | "leave"
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!open) { setShowLogoutChoice(false); setConfirmKind(null); }
  }, [open]);

  function go(key, e) {
    const routes = {
      account: "/me/account",
      profile: "/me/edit",
      terms: "/terms",
      privacy: "/privacy",
      contact: "/me/contact",
      about: "/me/about",
      recommend: "/me/recommend",
    };
    if (key === "version") return;
    const path = routes[key];
    if (!path) return;

    if (e) {
      const r = e.currentTarget.getBoundingClientRect();
      try {
        sessionStorage.setItem("menuOrigin", JSON.stringify({
          top: r.top, left: r.left, width: r.width, height: r.height, ts: Date.now(),
        }));
      } catch {}
    }
    onClose();
    router.push(path);
  }

  async function doLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function doLeave() {
    const { data: { session } } = await supabase.auth.getSession();
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`,
        { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }
      );
      if (!res.ok) {
        alert("退会処理に失敗しました。時間をおいて、もう一度お試しください。");
        return;
      }
    } catch {
      alert("通信に失敗しました。もう一度お試しください。");
      return;
    }
    await supabase.auth.signOut();
    window.location.href = "/signup";
  }

  if (!isMe) return null;

  return (
    <>
      <div className={`menu-ov${open ? " show" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ pointerEvents: open ? "auto" : "none" }}>
        <div className={`menu-panel${open ? " show" : ""}`} onClick={(e) => e.stopPropagation()}>
          <div className="menu-title">メニュー</div>

          {SECTIONS.map((sec, si) => (
            <div className="menu-sec" key={sec.label}>
              <div className="menu-sec-label" style={{ transitionDelay: open ? `${si * 70}ms` : "0ms" }}>{sec.label}</div>
              <div className="menu-group">
                {sec.items.map((item, ii) => (
                  <button
                    key={item.key}
                    className="menu-row"
                    style={{ transitionDelay: open ? `${si * 70 + ii * 45}ms` : "0ms" }}
                    onClick={(e) => go(item.key, e)}
                  >
                    <span>{item.text}</span>
                    {item.trailing && <span style={{ marginLeft: "auto", color: "var(--sub)", fontSize: 13 }}>{item.trailing}</span>}
                    {!item.trailing && <ChevronIcon />}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="menu-sec">
            <div className="menu-sec-label" style={{ transitionDelay: open ? "280ms" : "0ms" }}>ログアウト・退会</div>
            <div className="menu-group">
              <button
                className="menu-row"
                style={{ transitionDelay: open ? "280ms" : "0ms" }}
                onClick={() => setShowLogoutChoice((v) => !v)}
              >
                <span>選択する</span>
                <ChevronIcon />
              </button>
              {showLogoutChoice && (
                <>
                  <button className="menu-row" onClick={() => setConfirmKind("logout")}>
                    <span>ログアウト</span>
                  </button>
                  <button className="menu-row danger" onClick={() => setConfirmKind("leave")}>
                    <span>退会</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {confirmKind && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setConfirmKind(null); }}>
          <div className="sheet">
            {confirmKind === "logout" ? (
              <>
                <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 10 }}>ログアウトしますか？</p>
                <div className="row" style={{ display: "flex", gap: 8 }}>
                  <button className="btn ghost" style={{ flex: 1 }} onClick={() => setConfirmKind(null)}>やめる</button>
                  <button className="btn" style={{ flex: 1 }} onClick={doLogout}>ログアウト</button>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 10 }}>退会しますか？</p>
                <p style={{ color: "var(--sub)", fontSize: 14, marginBottom: 14 }}>
                  投稿・コメント・いいねがすべて削除されます。この操作は取り消せません。
                </p>
                <div className="row" style={{ display: "flex", gap: 8 }}>
                  <button className="btn ghost" style={{ flex: 1 }} onClick={() => setConfirmKind(null)}>やめる</button>
                  <button className="btn" style={{ flex: 1, background: "var(--heart)" }} onClick={doLeave}>退会する</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
export function MenuButton({ onClick }) {
  return (
    <button className="menu-btn" onClick={onClick} aria-label="メニュー">
      <MenuIcon />
    </button>
  );
}