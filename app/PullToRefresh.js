"use client";
import { useEffect, useRef, useState } from "react";

const THRESHOLD = 70;

export default function PullToRefresh({ onRefresh }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const active = useRef(false);

  useEffect(() => {
    function onTouchStart(e) {
      if (window.scrollY > 0 || refreshing) return;
      startY.current = e.touches[0].clientY;
      active.current = true;
    }
    function onTouchMove(e) {
      if (!active.current || startY.current === null) return;
      const diff = e.touches[0].clientY - startY.current;
      if (diff > 0 && window.scrollY === 0) {
        setPull(Math.min(diff * 0.5, 110));
      } else {
        active.current = false;
        setPull(0);
      }
    }
    async function onTouchEnd() {
      if (!active.current) return;
      active.current = false;
      if (pull >= THRESHOLD) {
        setRefreshing(true);
        setPull(THRESHOLD);
        await onRefresh();
        setRefreshing(false);
      }
      setPull(0);
      startY.current = null;
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [pull, refreshing, onRefresh]);

  const visible = pull > 0 || refreshing;
  const ready = pull >= THRESHOLD || refreshing;

  return (
    <div className="ptr-wrap" style={{ opacity: visible ? 1 : 0, transform: `translateY(${Math.max(pull, refreshing ? THRESHOLD : 0) - 46}px)` }}>
      <div className="ptr-badge" style={{ position: "relative" }}>
        <div className={`ptr-ripple${refreshing ? " anim" : ""}`} style={!refreshing ? { opacity: pull / THRESHOLD * 0.6 } : undefined} />
        <svg className="ptr-icon" viewBox="0 0 24 24" style={{ transform: refreshing ? "none" : `rotate(${ready ? 180 : pull * 2}deg)` }}>
          {refreshing ? (
            <g style={{ transformOrigin: "12px 12px", animation: "spin 0.9s linear infinite" }}>
              <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M4 12a8 8 0 018-8" />
            </g>
          ) : (
            <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M6 13l6 6 6-6" />
          )}
        </svg>
      </div>
      <style jsx>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}