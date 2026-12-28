// Adapted from https://design.yaps.ai/r/hero-app-tilt.json
// Section layout reference: https://21st.dev/community/sites/sanalabs.com?section=03-section
import { useCallback, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";

const FLATTEN_SPRING = { stiffness: 170, damping: 32, mass: 0.5 } as const;

export function HeroAppTilt({ reduce, children }: { reduce: boolean; children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const tilt = 12;
  const flat = useScrollFlatten(frameRef, reduce);
  const rotateX = useTransform(flat, (k) => (1 - k) * tilt);
  const scale = useTransform(flat, [0, 1], [0.94, 1]);
  const y = useTransform(flat, [0, 1], [24, 0]);

  return (
    <section className="@container relative isolate overflow-hidden about">
      <div className="wrap flex flex-col items-center text-center">
        {children}
        <div className="w-full [perspective:1200px]">
          <motion.div ref={frameRef} style={{ rotateX, scale, y, transformOrigin: "50% 0%" }}>
            <img className="study" loading="lazy" src="/images/study.webp" alt="" width="1962" height="801" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function useScrollFlatten(ref: RefObject<HTMLElement | null>, reduce: boolean): MotionValue<number> {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 20%"] });
  const raw = useMotionValue(reduce ? 1 : 0);
  const smooth = useSpring(raw, FLATTEN_SPRING);
  const start = useRef(0);
  const first = useRef(true);

  const update = useCallback(() => {
    const v = scrollYProgress.get();
    const k = reduce ? 1 : Math.max(0, Math.min(1, (v - start.current) / (1 - start.current)));
    raw.set(k);
    // No spring on the very first value, or the window would visibly swing into its start pose.
    if (first.current) {
      first.current = false;
      smooth.jump(k);
    }
  }, [reduce, raw, smooth, scrollYProgress]);
  useMotionValueEvent(scrollYProgress, "change", update);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      // The untransformed position (offsetTop chain), not the tilted box.
      let top = 0;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
      const vh = window.innerHeight;
      // Capped at 0.85 so a window that starts almost fully in view still has a little flatten left.
      start.current = Math.max(0, Math.min(0.85, (vh - top) / (vh * 0.8)));
      update();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref, update]);

  return reduce ? raw : smooth;
}
