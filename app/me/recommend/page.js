"use client";
import MorphPage from "../../MorphPage";

const SERVICES = [
  {
    id: "coconote",
    name: "ここノート",
    icon: "/services/coconote.webp",
    url: "https://www.kokonote-app.com/",
  },
];

const SERVICES2 = [
  {
    id: "coconote",
    name: "あめ→はれ",
    icon: "/services/am→hr.png",
    url: "https://am-hr.com/",
  },
];

export default function Recommend() {
  return (
    <MorphPage>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "56px 20px 120px" }}>
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 16 }}>運営者おすすめサービス</h1>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {SERVICES.map((item, index) => (
            <div
              key={item.id}
              className="card rec-item"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: 14,
                borderRadius: 18,
                animationDelay: `${index * 90}ms`,
              }}
            >
              <img
                src={item.icon}
                alt={item.name}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  objectFit: "cover",
                  flex: "none",
                  border: "1px solid var(--line)",
                }}
              />
              <span style={{ fontWeight: 700, fontSize: 16, flex: 1, minWidth: 0 }}>{item.name}</span>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{
                    width: "auto",
                    padding: "8px 16px",
                    fontSize: 13,
                    textDecoration: "none",
                    flex: "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  訪問する
                </a>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {SERVICES2.map((item, index) => (
            <div
              key={item.id}
              className="card rec-item"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: 14,
                borderRadius: 18,
                animationDelay: `${index * 90}ms`,
              }}
            >
              <img
                src={item.icon}
                alt={item.name}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  objectFit: "cover",
                  flex: "none",
                  border: "1px solid var(--line)",
                }}
              />
              <span style={{ fontWeight: 700, fontSize: 16, flex: 1, minWidth: 0 }}>{item.name}</span>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{
                    width: "auto",
                    padding: "8px 16px",
                    fontSize: 13,
                    textDecoration: "none",
                    flex: "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  訪問する
                </a>
              )}
            </div>
          ))}
        </div>

      </div>
    </MorphPage>
  );
}