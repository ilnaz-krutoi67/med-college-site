// Adapted from https://design.yaps.ai/r/header-hairline.json
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;
const EDGE = { lead: { type: "spring", stiffness: 660, damping: 46 }, trail: { type: "spring", stiffness: 320, damping: 31 } } as const;

export function useCommandK(onSearch: () => void) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyK" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onSearch();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onSearch]);
}

export function HoverLinks({ links, reduce }: { links: ReactNode[]; reduce: boolean }) {
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = useRef(false);
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const width = useTransform(() => Math.max(0, right.get() - left.get()));
  const opacity = useMotionValue(0);

  const moveTo = useCallback(
    (i: number | null) => {
      const el = i === null ? null : itemRefs.current[i];
      if (!el) {
        shown.current = false;
        animate(opacity, 0, { duration: reduce ? 0.1 : 0.16, ease: EASE_IN });
        return;
      }
      const row = listRef.current;
      if (!row) return;
      const bounds = row.getBoundingClientRect();
      const rowWidth = Number.parseFloat(getComputedStyle(row).width);
      const scale = rowWidth > 0 ? bounds.width / rowWidth : 1;
      if (!(scale > 0)) return;
      const target = el.getBoundingClientRect();
      const L = (target.left - bounds.left) / scale;
      const R = (target.right - bounds.left) / scale;
      if (!shown.current || reduce) {
        // Appear in place; only glide once it is already visible.
        left.jump(L);
        right.jump(R);
        shown.current = true;
        animate(opacity, 1, { duration: reduce ? 0.1 : 0.14, ease: EASE_OUT });
        return;
      }
      const goingRight = L > left.get();
      animate(left, L, goingRight ? EDGE.trail : EDGE.lead);
      animate(right, R, goingRight ? EDGE.lead : EDGE.trail);
      animate(opacity, 1, { duration: 0.12 });
    },
    [left, right, opacity, reduce],
  );

  useLayoutEffect(() => {
    moveTo(hovered);
  }, [hovered, moveTo]);

  useEffect(() => {
    const row = listRef.current;
    if (!row) return;
    const observer = new ResizeObserver(() => moveTo(hovered));
    observer.observe(row);
    for (const item of itemRefs.current) if (item) observer.observe(item);
    return () => observer.disconnect();
  }, [hovered, links, moveTo]);

  return (
    <ul ref={listRef} className="nav-links" onPointerLeave={() => setHovered(null)}>
      <motion.li aria-hidden="true" className="hairline" style={{ x: left, width, opacity }} />
      {links.map((link, index) => (
        <li key={index}
          ref={el => { itemRefs.current[index] = el; }}
          onPointerEnter={e => e.pointerType === "mouse" && setHovered(index)}
          onFocus={() => setHovered(index)}
          onBlur={() => setHovered(null)}
        >
          {link}
        </li>
      ))}
    </ul>
  );
}
