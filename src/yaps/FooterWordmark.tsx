// Adapted from https://design.yaps.ai/r/footer-wordmark.json
import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";

const ESTIMATE = { advance: 58, ascent: 74 };
const EASE = [0.22, 1, 0.36, 1] as const;
const RISE = [0.6, 0, 0.2, 1] as const;
const T = { markDur: 0.9, riseDur: 1.1 };
type Box = { x: number; w: number; asc: number };
const metal = [
  {at: "0%", color: "#b5f1d5", opacity: 0.28},
  {at: "100%", color: "#b5f1d5", opacity: 0.06}
];

export function FooterWordmark({ text, reduce }: { text: string; reduce: boolean }) {
  const clip = 0.09;
  const gradientId = `${useId()}-metal`;
  const ref = useRef<SVGTextElement>(null);
  const [box, setBox] = useState<Box>({ x: 0, w: text.length * ESTIMATE.advance, asc: ESTIMATE.ascent });
  const [measured, setMeasured] = useState(false);

  useEffect(() => {
    let live = true;
    const measure = () => {
      const el = ref.current;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!el || !ctx || !live) return;
      const cs = getComputedStyle(el);
      ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const m = ctx.measureText(text);
      const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      if (w > 0) {
        setBox({ x: -m.actualBoundingBoxLeft, w, asc: m.actualBoundingBoxAscent });
        setMeasured(true);
      }
    };
    measure();
    document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [text]);

  const c = Math.min(Math.max(clip, 0), 0.3);
  const h = box.asc * (1 - c);
  const shown = measured;

  return (
    /* The wrapper is the floor: it fades and sharpens, and clips the word as it climbs. */
    <motion.div
      aria-hidden="true"
      className="mt-6 select-none overflow-hidden @2xl:mt-8"
      initial={false}
      animate={shown ? { opacity: 1, filter: "blur(0px)" } : { opacity: 0, filter: reduce ? "blur(0px)" : "blur(8px)" }}
      transition={{ duration: reduce ? 0.15 : T.markDur, ease: EASE, delay: 0 }}
    >
      {/*
        The climb moves the whole SVG (its own layer, painted once) from fully
        below the floor to resting, rather than moving the text inside it,
        which would repaint the big gradient type on every frame.
      */}
      <motion.svg
        viewBox={`${box.x} ${-box.asc} ${box.w} ${h}`}
        className="block w-full overflow-hidden will-change-transform"
        initial={false}
        animate={{ y: shown || reduce ? "0%" : "100%" }}
        transition={{ duration: reduce ? 0 : T.riseDur, ease: RISE, delay: 0 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
            {metal.map((s) => (
              <stop key={s.at} offset={s.at} stopColor={s.color} stopOpacity={s.opacity} />
            ))}
          </linearGradient>
        </defs>
        <text ref={ref} fontSize="100" fill={`url(#${gradientId})`} className="font-display font-semibold tracking-[-0.065em]">
          {text}
        </text>
      </motion.svg>
    </motion.div>
  );
}
