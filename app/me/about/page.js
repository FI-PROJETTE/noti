import MorphPage from "../../MorphPage";

const XIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23 22h-6.9l-5.4-6.9L4.4 22H1.3l8.1-9.3L1 2h7.1l4.9 6.3L18.9 2zm-1.2 18h1.9L7.4 4H5.4l12.3 16z" /></svg>
);
const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M22 12s0-3.2-.4-4.7a2.9 2.9 0 00-2-2C17.9 5 12 5 12 5s-5.9 0-7.6.3a2.9 2.9 0 00-2 2C2 8.8 2 12 2 12s0 3.2.4 4.7a2.9 2.9 0 002 2C6.1 19 12 19 12 19s5.9 0 7.6-.3a2.9 2.9 0 002-2C22 15.2 22 12 22 12zM10 15.5v-7l6 3.5-6 3.5z" /></svg>
);

export default function About() {
  return (
    <MorphPage>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "72px 20px 120px" }}>
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 20 }}>運営元情報</h1>

        <div className="card" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 4 }}>開発チーム</div>
          <div style={{ fontWeight: 700, fontSize: 17 }}>F.I PROJETTE</div>
        </div>

        <div className="card" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 4 }}>チーム創設者</div>
          <div style={{ fontWeight: 700, fontSize: 17 }}>なとす<span style={{ fontWeight: 400, color: "var(--sub)", fontSize: 14 }}>【自称有名人】</span></div>
        </div>

        <div className="card" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 4 }}>チーム設立</div>
          <div style={{ fontWeight: 700, fontSize: 17 }}>12月17日</div>
        </div>

        <div className="card">
          <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 12 }}>公式アカウント</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <a
              href="https://x.com/fiprojette"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, background: "var(--cl)", color: "var(--tx)", textDecoration: "none" }}
            >
              <span style={{ width: 38, height: 38, borderRadius: "50%", background: "#000", color: "#fff", display: "grid", placeItems: "center", flex: "none" }}>
                <XIcon />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>X (Twitter)</div>
                <div style={{ fontSize: 12, color: "var(--sub)" }}>@fiprojette</div>
              </div>
            </a>

            <a
              href="https://youtube.com/@fiprojette?si=EdLMLCwdVzmjP1VW"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, background: "var(--cl)", color: "var(--tx)", textDecoration: "none" }}
            >
              <span style={{ width: 38, height: 38, borderRadius: "50%", background: "#FF0000", color: "#fff", display: "grid", placeItems: "center", flex: "none" }}>
                <YouTubeIcon />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>YouTube</div>
                <div style={{ fontSize: 12, color: "var(--sub)" }}>@fiprojette</div>
              </div>
            </a>
          </div>
        </div>
      </div>
    </MorphPage>
  );
}