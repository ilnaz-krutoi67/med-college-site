// Adapted from https://design.yaps.ai/r/media-story-deck.json
import { useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Activity } from "lucide-react";
import { motion, useAnimationControls } from "motion/react";
import FoldText from "../react-bits/FoldText";
import { useLanguage, useLinks, type Publication } from "../content";

function StoryPanel({ slide, index, count }: { slide: Publication; index: number; count: number }) {
  const { t, reduce, titleOf } = useLanguage();
  const { apply, groupFor } = useLinks();
  const entrance = useAnimationControls();
  useLayoutEffect(() => {
    entrance.stop();
    if (reduce) entrance.set({ opacity: 1, y: 0 });
    else void entrance.start({ opacity: 1, y: 0, transition: { duration: 0.32 } });
    return () => entrance.stop();
  }, [entrance, reduce]);
  const label = t(slide.label || "", slide.label_tt || "");
  return (
    <motion.div
      role="group"
      aria-roledescription={t("Слайд", "Слайд")}
      aria-label={`${index + 1} / ${count}`}
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={entrance}
      className="story"
    >
      <img className="story-image" src={slide.cover} fetchPriority="high" alt="" />
      <div className="shade" />
      <div className="wrap">
        <div className="story-text">
          {label && <p className="eyebrow"><Activity size={25} />{label}</p>}
          <h1>
            {reduce ? titleOf(slide) : <FoldText text={titleOf(slide)} splitBy="line"
              fontWeight="inherit" fontSize="inherit" duration={0.62} stagger={0.09} />}
          </h1>
          <div className="actions">
            {slide.url ?
              <a className="btn primary" href={slide.url}>{t("Подробнее", "Тулырак")}<ArrowUpRight /></a> :
              <>
                <a className="btn primary" href={apply.href}>{groupFor('admission').title}<ArrowUpRight /></a>
                <a className="btn secondary" href={groupFor('students').href}>{groupFor('students').title}<ArrowUpRight /></a>
              </>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function StoryDeck({ slides }: { slides: Publication[] }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  function go(next: number) {
    setIndex((next + slides.length) % slides.length);
  }
  if (!slide) return <h1 className="wrap section">{t("Набережночелнинский медицинский колледж", "Яр Чаллы медицина көллияте")}</h1>;
  return (
    <section aria-label={t("Главное", "Иң мөһиме")} aria-roledescription={t("Карусель", "Карусель")}
      className="deck" data-slide={index}>
      <div aria-live="polite">
        <StoryPanel key={index} slide={slide} index={index} count={slides.length} />
      </div>
      {slides.length > 1 && <div className="wrap controls">
        <button type="button" aria-label={t("Предыдущий слайд", "Алдагы слайд")} onClick={() => go(index - 1)}>
          <ArrowLeft size={21} />
        </button>
        <button type="button" aria-label={t("Следующий слайд", "Киләсе слайд")} onClick={() => go(index + 1)}>
          <ArrowRight size={21} />
        </button>
        <p role="status">
          {String(index + 1).padStart(2, "0")}
          <span className="track"><span style={{ width: (index + 1) / slides.length * 100 + "%" }} /></span>
          <span>{String(slides.length).padStart(2, "0")}</span>
        </p>
      </div>}
    </section>
  );
}
