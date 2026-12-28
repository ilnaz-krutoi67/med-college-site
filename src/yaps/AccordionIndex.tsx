// Adapted from https://design.yaps.ai/r/content-accordion-index.json
import { type ReactNode, useId, useState } from "react";
import { Plus, Minus } from "lucide-react";
import { motion } from "motion/react";

type AccordionEntry = { id: string; question: string; answer: ReactNode };
export function AccordionIndex({ items, reduce }: { items: AccordionEntry[]; reduce: boolean }) {
  const id = useId();
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  return (
    <div className="accordion">
      {items.map((item, i) => {
        const expanded = open === item.id;
        const panel = `${id}-${i}`;
        return (
          <div key={item.id} className="border-t border-[var(--line)]">
            <h2>
              <button
                type="button"
                id={`${panel}-trigger`}
                aria-expanded={expanded}
                aria-controls={panel}
                onClick={() => setOpen(expanded ? null : item.id)}
                className="flex items-center justify-between w-full text-left py-5 gap-4"
              >
                {item.question}
                {expanded ? (
                  <Minus size={22} className="shrink-0" aria-hidden="true" />
                ) : (
                  <Plus size={22} className="shrink-0" aria-hidden="true" />
                )}
              </button>
            </h2>
            <div id={panel} role="region" aria-labelledby={`${panel}-trigger`} hidden={!expanded}>
              {expanded && <motion.div initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
                {item.answer}
              </motion.div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
