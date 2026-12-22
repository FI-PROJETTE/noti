"use client";
import { useEffect, useState } from "react";

// originRect: { top, left, width, height } クリック元の位置
// targetSelector: 着地先の要素を探すための data 属性値
export default function AvatarFly({ src, originRect, onDone }) {
  const [style, setStyle] = useState(null);

  useEffect(() => {
    if (!originRect) { onDone(); return; }

    // 最初は、クリックされた位置・大きさで、アニメ無しに表示
    setStyle({
      top: originRect.top, left: originRect.left,
      width: originRect.width, height: originRect.height,
      borderRadius: "50%",
    });

    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = document.querySelector('[data-avatar-target="true"]');
        if (target) {
          const r = target.getBoundingClientRect();
          target.classList.add("hide-for-fly");
          setStyle({ top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: "50%" });
        } else {
          // 着地先が見つからない場合は、画面中央でふわっと消す
          setStyle({
            top: window.innerHeight / 2 - 46, left: window.innerWidth / 2 - 46,
            width: 92, height: 92, borderRadius: "50%", opacity: 0,
          });
        }
        setTimeout(() => {
          const t = document.querySelector('[data-avatar-target="true"]');
          if (t) t.classList.remove("hide-for-fly");
          onDone();
        }, 520);
      });
    });
    return () => cancelAnimationFrame(id);
  }, []);

  if (!style) return null;

  return (
    <img
      src={src}
      className="avatar-fly"
      style={style}
    />
  );
}