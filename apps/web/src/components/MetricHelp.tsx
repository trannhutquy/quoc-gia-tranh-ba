import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { METRIC_GUIDES, MetricKey } from "../data/metricGuide.js";

interface MetricHelpProps {
  metric: MetricKey;
  className?: string;
}

interface PopoverPosition {
  top: number;
  left: number;
  above: boolean;
}

/**
 * Nút chấm hỏi nhỏ đặt cạnh tên chỉ số; mở tooltip giải thích chỉ số đó
 * bằng hover, focus hoặc tap. Tooltip render qua portal để không bị cắt
 * bởi các panel có overflow/backdrop-filter.
 */
export function MetricHelp({ metric, className = "" }: MetricHelpProps) {
  const guide = METRIC_GUIDES[metric];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PopoverPosition | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  const tooltipId = useId();

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = 288;
    const gap = 8;
    const margin = 8;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.min(
      Math.max(rect.left + rect.width / 2 - width / 2, margin),
      maxLeft
    );
    const estimatedHeight = 170;
    const above =
      rect.bottom + gap + estimatedHeight > window.innerHeight &&
      rect.top > estimatedHeight + gap;
    const top = above
      ? Math.max(margin, rect.top - gap)
      : Math.min(window.innerHeight - margin, rect.bottom + gap);
    setPos({ top, left, above });
  }, []);

  const show = useCallback(() => {
    cancelClose();
    updatePosition();
    setOpen(true);
  }, [cancelClose, updatePosition]);

  const hideSoon = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(false), 140);
  }, [cancelClose]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (btnRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest("[data-metric-help-tip]")
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const handleViewportChange = () => setOpen(false);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open]);

  useEffect(() => cancelClose, [cancelClose]);

  return (
    <span className="inline-flex align-middle">
      <button
        ref={btnRef}
        type="button"
        aria-label={`Giải thích chỉ số ${guide.label}`}
        aria-expanded={open}
        aria-describedby={open && pos ? tooltipId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          show();
        }}
        onMouseEnter={show}
        onMouseLeave={hideSoon}
        onFocus={show}
        onBlur={hideSoon}
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#93a8bc]/40 text-[#93a8bc] transition-colors hover:border-[#f3d489]/70 hover:text-[#f3d489] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3d489]/60 ${className}`}
      >
        <Info className="h-2.5 w-2.5" aria-hidden="true" />
      </button>
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            id={tooltipId}
            data-metric-help-tip=""
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: 288,
              transform: pos.above ? "translateY(-100%)" : undefined,
            }}
            className="anim-fade z-[100] rounded-xl border border-[#e7b85a]/40 bg-[#07131f] p-3 text-left shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
            onMouseEnter={cancelClose}
            onMouseLeave={hideSoon}
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#f3d489]">
                {guide.label}
              </span>
              <span className="rounded-full border border-[rgba(148,180,204,0.24)] bg-[#13273d] px-2 py-0.5 text-[10px] font-semibold text-[#9bc8ff]">
                {guide.scale}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#dbe8f5]">
              {guide.description}
            </p>
            <p className="mt-2 text-[11px] font-semibold text-[#93a8bc]">
              {guide.goodDirection > 0
                ? "↑ Tăng là tốt, giảm là bất lợi."
                : "↓ Giảm là tốt, tăng là bất lợi."}
            </p>
          </div>,
          document.body
        )}
    </span>
  );
}
