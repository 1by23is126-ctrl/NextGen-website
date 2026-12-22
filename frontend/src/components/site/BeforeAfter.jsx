import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { MoveHorizontal } from "lucide-react";
import ResponsivePicture from "@/components/site/ResponsiveImage";

export default function BeforeAfter({
  before,
  after,
  labelBefore = "Before",
  labelAfter = "After",
  altBefore = "Interior before transformation",
  altAfter = "Completed interior transformation",
}) {
  const [pos, setPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const ref = useRef(null);
  const cachedRect = useRef(null);
  const autoDemo = useRef(true);
  const timeouts = useRef([]);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const animate = [26, 74, 50];
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[0]);
      }, 600),
    );
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[1]);
      }, 1400),
    );
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[2]);
      }, 2200),
    );
    return () => timeouts.current.forEach((id) => window.clearTimeout(id));
  }, [prefersReducedMotion]);

  useEffect(() => {
    const invalidate = () => {
      cachedRect.current = null;
    };
    window.addEventListener("resize", invalidate, { passive: true });
    return () => window.removeEventListener("resize", invalidate);
  }, []);

  const stopAuto = () => {
    if (!autoDemo.current) return;
    autoDemo.current = false;
    timeouts.current.forEach((id) => window.clearTimeout(id));
    timeouts.current = [];
  };

  const move = (clientX) => {
    if (!ref.current || clientX == null) return;
    if (!cachedRect.current) {
      cachedRect.current = ref.current.getBoundingClientRect();
    }
    const rect = cachedRect.current;
    if (!rect.width) return;
    const x = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, x)));
  };

  const onPointerDown = (e) => {
    stopAuto();
    cachedRect.current = ref.current?.getBoundingClientRect() || null;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    move(e.clientX);
  };

  const onPointerMove = (e) => {
    if (!isDragging) return;
    move(e.clientX);
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    cachedRect.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onKeyDown = (e) => {
    stopAuto();
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPos((p) => Math.max(0, p - 5));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPos((p) => Math.min(100, p + 5));
    }
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Compare before and after interior transformation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      data-testid="before-after-slider"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      style={{ touchAction: "pan-y" }}
      className="relative w-full aspect-[16/10] overflow-hidden select-none cursor-ew-resize bg-[#EFE6D6] rounded-[2px] border border-[#D7C7AE]"
    >
      <ResponsivePicture
        src={after}
        alt={altAfter}
        sizes="(max-width: 1024px) 100vw, 66vw"
        pictureClassName="absolute inset-0 w-full h-full"
        className="w-full h-full object-cover"
        loading="lazy"
      />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          clipPath: `inset(0 ${100 - pos}% 0 0)`,
          transition: isDragging || prefersReducedMotion ? "none" : "clip-path 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <ResponsivePicture
          src={before}
          alt={altBefore}
          sizes="(max-width: 1024px) 100vw, 66vw"
          pictureClassName="absolute inset-0 w-full h-full"
          className="w-full h-full object-cover grayscale contrast-105"
          loading="lazy"
        />
      </div>
      <div
        className="absolute top-0 bottom-0 w-px bg-[#FCFBF8] shadow-[0_0_0_1px_rgba(36,30,24,0.28)]"
        style={{
          left: `${pos}%`,
          transition: isDragging || prefersReducedMotion ? "none" : "left 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-[2px] bg-[#FCFBF8] border border-[#D7C7AE] flex items-center justify-center shadow-md">
          <MoveHorizontal size={16} className="text-[#7A5415]" />
        </div>
      </div>
      <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 max-w-[44%] sm:max-w-none truncate text-[8.5px] sm:text-[10px] font-semibold tracking-[0.08em] sm:tracking-[0.22em] uppercase text-[#241E18] bg-[#FCFBF8]/90 border border-[#D7C7AE] px-2 sm:px-3 py-1 sm:py-1.5 backdrop-blur-sm pointer-events-none">
        {labelBefore}
      </div>
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 max-w-[52%] sm:max-w-none truncate text-[8.5px] sm:text-[10px] font-semibold tracking-[0.08em] sm:tracking-[0.22em] uppercase text-white bg-[#7A5415]/90 border border-[#56390B] px-2 sm:px-3 py-1 sm:py-1.5 backdrop-blur-sm pointer-events-none">
        {labelAfter}
      </div>
    </div>
  );
}
