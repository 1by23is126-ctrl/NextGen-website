import { useEffect, useRef, useState } from "react";
import { ChevronsLeftRight } from "lucide-react";

export default function BeforeAfter({ before, after, labelBefore = "Before", labelAfter = "After" }) {
  const [pos, setPos] = useState(50);
  const ref = useRef(null);
  const dragging = useRef(false);
  const autoDemo = useRef(true);
  const timeouts = useRef([]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return undefined;

    const animate = [24, 76, 50];
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[0]);
      }, 500),
    );
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[1]);
      }, 1300),
    );
    timeouts.current.push(
      window.setTimeout(() => {
        if (!autoDemo.current) return;
        setPos(animate[2]);
      }, 2100),
    );
    return () => timeouts.current.forEach((id) => window.clearTimeout(id));
  }, []);

  const stopAuto = () => {
    if (!autoDemo.current) return;
    autoDemo.current = false;
    timeouts.current.forEach((id) => window.clearTimeout(id));
    timeouts.current = [];
  };

  const move = (clientX) => {
    if (!ref.current || typeof clientX !== "number") return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(8, Math.min(92, x)));
  };

  const onDown = (e) => {
    stopAuto();
    dragging.current = true;
    ref.current?.setPointerCapture?.(e.pointerId);
    move(e.clientX);
  };

  const onMove = (e) => {
    if (!dragging.current) return;
    move(e.clientX);
  };

  const onUp = () => {
    dragging.current = false;
  };

  const onKeyDown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    stopAuto();
    e.preventDefault();
    setPos((value) => Math.max(8, Math.min(92, value + (e.key === "ArrowRight" ? 4 : -4))));
  };

  return (
    <div
      ref={ref}
      data-testid="before-after-slider"
      role="slider"
      tabIndex={0}
      aria-label={`${labelBefore} and ${labelAfter} comparison`}
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={Math.round(pos)}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onUp}
      onKeyDown={onKeyDown}
      className="relative w-full aspect-[16/10] overflow-hidden select-none cursor-ew-resize touch-none bg-[#0B0B0D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A86A]"
    >
      <img src={after} alt={labelAfter} className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)`, transition: dragging.current ? "none" : "clip-path 0.16s ease-out" }}
      >
        <img src={before} alt={labelBefore} className="absolute inset-0 w-full h-full object-cover" />
      </div>
      <div
        className="absolute top-0 bottom-0 w-px bg-[#F7F5F2] shadow-[0_0_24px_rgba(0,0,0,0.35)]"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#C9A86A]/70 bg-[#F7F5F2]/95 shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
          <ChevronsLeftRight size={20} className="text-[#0B0B0D]" strokeWidth={1.4} />
        </div>
      </div>
      <div className="absolute top-4 left-4 bg-[#0B0B0D]/65 px-3 py-1.5 text-[10px] uppercase tracking-[0.24em] text-[#F7F5F2] backdrop-blur-sm">{labelBefore}</div>
      <div className="absolute top-4 right-4 bg-[#0B0B0D]/65 px-3 py-1.5 text-[10px] uppercase tracking-[0.24em] text-[#F7F5F2] backdrop-blur-sm">{labelAfter}</div>
    </div>
  );
}
