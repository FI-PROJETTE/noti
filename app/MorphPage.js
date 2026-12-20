"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const BackIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>
);

export default function MorphPage({ children, bg }) {
  const [style, setStyle] = useState({ transform: "none", opacity: 1 });
  const originRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    let origin = null;
    try {
      const raw = sessionStorage.getItem("menuOrigin");
      if (raw) {
        const o = JSON.parse(raw);
        if (Date.now() - o.ts < 1500) origin = o;
      }
    } catch {}
    sessionStorage.removeItem("menuOrigin");

    if (!origin) return;
    originRef.current = origin;

    const w = window.innerWidth, h = window.innerHeight;
    const scaleX = origin.width / w;
    const scaleY = origin.height / h;
    const dx = origin.left + origin.width / 2 - w / 2;
    const dy = origin.top + origin.height / 2 - h / 2;

    setStyle({ transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0.5 });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setStyle({ transform: "translate(0px, 0px) scale(1, 1)", opacity: 1 });
      });
    });
  }, []);

  function close() {
    const origin = originRef.current;
    if (origin) {
      const w = window.innerWidth, h = window.innerHeight;
      const scaleX = origin.width / w;
      const scaleY = origin.height / h;
      const dx = origin.left + origin.width / 2 - w / 2;
      const dy = origin.top + origin.height / 2 - h / 2;
      setStyle({ transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0.5 });
      setTimeout(() => router.back(), 320);
    } else {
      router.back();
    }
  }

  return (
    <div className="morph-root" style={{ ...style, background: bg || "var(--bg)" }}>
      <button className="morph-back" onClick={close} aria-label="戻る"><BackIcon /></button>
      {children}
    </div>
  );
}