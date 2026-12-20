"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const BackIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>
);

function rectFromOrigin(origin) {
  const w = window.innerWidth, h = window.innerHeight;
  const scaleX = origin.width / w;
  const scaleY = origin.height / h;
  const dx = origin.left + origin.width / 2 - w / 2;
  const dy = origin.top + origin.height / 2 - h / 2;
  return { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0.4 };
}

export default function MorphPage({ children, bg }) {
  const [style, setStyle] = useState({ transform: "none", opacity: 1, transition: "none" });
  const originRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    let origin = null;
    try {
      const raw = sessionStorage.getItem("menuOrigin");
      if (raw) {
        const o = JSON.parse(raw);
        if (Date.now() - o.ts < 2000) origin = o;
      }
    } catch {}
    sessionStorage.removeItem("menuOrigin");

    if (!origin) return;
    originRef.current = origin;

    setStyle({ ...rectFromOrigin(origin), transition: "none" });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setStyle({ transform: "translate(0px, 0px) scale(1, 1)", opacity: 1, transition: "transform .55s cubic-bezier(.25,1,.3,1), opacity .55s ease" });
      });
    });
  }, []);

  function close() {
    const origin = originRef.current;
    if (origin) {
      setStyle({ ...rectFromOrigin(origin), transition: "transform .4s cubic-bezier(.3,.9,.25,1), opacity .4s ease" });
      setTimeout(() => router.back(), 340);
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