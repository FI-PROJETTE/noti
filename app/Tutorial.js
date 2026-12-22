"use client";
import { useState } from "react";

const HomeIcon = () => (
  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>
);
const HelloIcon = () => (
  <svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="2.3" /><circle cx="17" cy="16" r="2.3" /><circle cx="7" cy="16" r="2.3" /></svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg>
);

const STEPS = [
  {
    icon: <HomeIcon />,
    title: "ようこそ、notiへ",
    text: "ホームには、フォロー中の人の投稿だけが並びます。推しや好きなチャンネルの最新情報を見ることができます。",
  },
  {
    icon: <HelloIcon />,
    title: "ハローで、みんなと出会う",
    text: "まだ誰もフォローしていない時は、「ハロー」タブを開いてみましょう。みんなの投稿が見られて、その場でフォローできます。",
  },
  {
    icon: <PlusIcon />,
    title: "気軽にシェア",
    text: "右下の「＋」から、画像・音声・テキストを投稿できます。どれか1つだけでも大丈夫です。",
  },
  {
    icon: <ClockIcon />,
    title: "投稿は7日で消えます",
    text: "noti の投稿は、7日経つと自動的に消えていきます。今この瞬間を、気負わずシェアしてください。",
  },
];

export default function Tutorial({ onClose }) {
  const [step, setStep] = useState(0);
  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  return (
    <div className="tut-ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="tut-card" key={step}>
        <div className="tut-icon">{current.icon}</div>
        <h2 style={{ fontWeight: 900, fontSize: 19, marginBottom: 10 }}>{current.title}</h2>
        <p style={{ color: "var(--sub)", fontSize: 14, lineHeight: 1.8 }}>{current.text}</p>

        <div className="tut-dots">
          {STEPS.map((_, i) => (
            <span key={i} className={i === step ? "active" : ""} />
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {step > 0 && (
            <button className="btn ghost" style={{ flex: 1 }} onClick={() => setStep((s) => s - 1)}>戻る</button>
          )}
          <button className="btn" style={{ flex: step > 0 ? 2 : 1 }} onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}>
            {isLast ? "はじめる" : "次へ"}
          </button>
        </div>

        {!isLast && (
          <button onClick={onClose} style={{ marginTop: 14, fontSize: 13, color: "var(--sub)", textDecoration: "underline" }}>
            スキップする
          </button>
        )}
      </div>
    </div>
  );
}