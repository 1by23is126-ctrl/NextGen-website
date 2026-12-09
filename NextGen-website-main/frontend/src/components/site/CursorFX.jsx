import { useEffect, useMemo, useRef } from "react";

export default function CursorFX() {
  const disabled = useMemo(() => {
    if (typeof window === "undefined") return true;
    const isTouch =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return isTouch || reduced;
  }, []);

  const dotRef = useRef(null);
  const target = useRef({ x: -100, y: -100 });
  const current = useRef({ x: -100, y: -100 });
  const hovered = useRef(false);
  const activeMagnetic = useRef(null);
  const cachedRect = useRef(null);
  const rafId = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined" || disabled) return undefined;

    const updateCursor = (event) => {
      target.current.x = event.clientX;
      target.current.y = event.clientY;

      if (activeMagnetic.current) {
        if (!cachedRect.current) {
          cachedRect.current = activeMagnetic.current.getBoundingClientRect();
        }
        const rect = cachedRect.current;
        const offsetX = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
        const offsetY = ((event.clientY - rect.top) / rect.height - 0.5) * 6;
        activeMagnetic.current.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
      }
    };

    const onPointerOver = (event) => {
      const hit = event.target.closest("a,button,.ngi-image-zoom,.magnetic");
      hovered.current = !!hit;

      const magnetic = event.target.closest(".magnetic");
      if (magnetic) {
        activeMagnetic.current = magnetic;
        cachedRect.current = magnetic.getBoundingClientRect();
        magnetic.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)";
      }
    };

    const onPointerOut = (event) => {
      const related = event.relatedTarget;
      const staysHovered =
        related && related.closest && related.closest("a,button,.ngi-image-zoom,.magnetic");
      if (!staysHovered) hovered.current = false;

      const magnetic = event.target.closest(".magnetic");
      if (magnetic && activeMagnetic.current === magnetic) {
        magnetic.style.transform = "";
        activeMagnetic.current = null;
        cachedRect.current = null;
      }
    };

    const tick = () => {
      current.current.x += (target.current.x - current.current.x) * 0.22;
      current.current.y += (target.current.y - current.current.y) * 0.22;

      if (dotRef.current) {
        const scale = hovered.current ? 1 : 0.35;
        dotRef.current.style.transform = `translate3d(${current.current.x - 24}px, ${current.current.y - 24}px, 0) scale(${scale})`;
        dotRef.current.style.backgroundColor = hovered.current
          ? "rgba(122, 84, 21, 0.14)"
          : "transparent";
        dotRef.current.style.borderColor = hovered.current
          ? "rgba(122, 84, 21, 0.9)"
          : "rgba(154, 116, 56, 0.6)";
      }
      rafId.current = requestAnimationFrame(tick);
    };
    rafId.current = requestAnimationFrame(tick);

    window.addEventListener("pointermove", updateCursor, { passive: true });
    window.addEventListener("pointerover", onPointerOver);
    window.addEventListener("pointerout", onPointerOut);

    return () => {
      window.removeEventListener("pointermove", updateCursor);
      window.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerout", onPointerOut);
      if (activeMagnetic.current) activeMagnetic.current.style.transform = "";
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[60] pointer-events-none hidden lg:block rounded-full"
      style={{
        width: 48,
        height: 48,
        border: "1px solid rgba(179, 139, 89, 0.55)",
        transformOrigin: "center",
        willChange: "transform",
        transform: "translate3d(-100px, -100px, 0) scale(0.35)",
        transition: "background-color 0.2s ease, border-color 0.2s ease",
      }}
    />
  );
}
