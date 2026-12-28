import { Blocks } from "./Blocks";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, FileText, GraduationCap, HeartHandshake, Landmark, MapPin, Stethoscope } from "lucide-react";
import { newsPage, noticesPage, useSite, useLanguage, useLinks, type Publication } from "./content";
import { StoryDeck } from "./yaps/StoryDeck";
import { HeroAppTilt } from "./yaps/HeroAppTilt";
import ScrollReveal from "./react-bits/ScrollReveal";

export function Updates({ items, archive }: { items: Publication[]; archive?: "news" | "notice" }) {
  const { news, notices: noticeLink } = useLinks();
  const { tt, t, titleOf } = useLanguage();
  const [notices, setNotices] = useState(archive === "notice");
  const list = items.filter(item => item.kind === (notices ? "notice" : "news")).slice(0, archive ? undefined : 3);
  return (
    <section className="wrap updates" id="news">
      {!archive && <div className="section-title">
        <h2><button aria-pressed={!notices} onClick={() => setNotices(false)}>{news.label}</button></h2>
        <h2><button aria-pressed={notices} onClick={() => setNotices(true)}>{noticeLink.label}</button></h2>
        <a className="text-link" href={notices ? noticesPage : newsPage}>
          {notices ? t("Все объявления", "Барлык белдерүләр") : t("Все новости", "Барлык яңалыклар")}<ArrowRight size={20} />
        </a>
      </div>}
      <div className={notices ? "announcements" : "posts"} aria-live="polite">
        {list.map(item =>
          <a key={item.url + item.title} href={item.url}>
            {item.cover && <div><img loading="lazy" src={item.cover} alt="" /></div>}
            {item.date && <time dateTime={item.date}>{new Date(item.date + "T12:00:00").toLocaleDateString(tt ? "tt-RU" : "ru-RU", {
              day: "numeric", month: "long", year: "numeric",
            })}</time>}
            <h3>{titleOf(item)}{notices && <ArrowUpRight />}</h3>
          </a>
        )}
        {!list.length && <p>{t("Публикаций пока нет", "Әлегә язмалар юк")}</p>}
      </div>
    </section>
  );
}

function About() {
  const { t, reduce } = useLanguage();
  const { facts, library, forPage } = useLinks();
  const block = useSite().blocks.find(b => b.key === "about");
  if (!block) return null;
  const intro = t(block.body,block.body_tt);
  const features = [
    { ...forPage(22, 1), label: t("Специальности", "Белгечлекләр"), Icon: Stethoscope },
    { ...library, Icon: BookOpen },
    { label: t("Волонтёрство", "Волонтёрлык"), href: forPage(61, 8).href, Icon: HeartHandshake },
    { label: "WorldSkills", href: forPage(57, 7).href, Icon: Landmark },
  ];
  return (
    <HeroAppTilt reduce={reduce}>
      <h2>{t(block.title, block.title_tt)}</h2>
      {reduce ? <p className="intro">{intro}</p> :
        <ScrollReveal baseRotation={0} baseOpacity={0.3} blurStrength={2} wordAnimationEnd="bottom 65%" textClassName="intro">
          {intro}
        </ScrollReveal>}
      <a className="btn green" href={facts.href}>{facts.label}<ArrowUpRight /></a>
      <div className="features">
        {features.map(({ Icon, href, label }) => <a href={href} key={href}><Icon />{label}</a>)}
      </div>
    </HeroAppTilt>
  );
}

export function Home({ publications }: { publications: Publication[] }) {
  const { t } = useLanguage();
  const { schedule, apply, docs, contacts } = useLinks();
  const shortcuts = [
    { ...schedule, Icon: CalendarDays },
    { ...apply, Icon: GraduationCap },
    { ...docs, Icon: FileText },
    { ...contacts, Icon: MapPin },
  ];
  return <>
    <StoryDeck slides={publications.filter(item => item.kind === "slide")} />
    <nav className="wrap shortcuts" aria-label={t("Быстрые ссылки", "Тиз сылтамалар")}>
      {shortcuts.map(({ label, href, Icon }) =>
        <a key={href} href={href}>
          <span><Icon /></span>{label}<ArrowUpRight />
        </a>
      )}
    </nav>
    <div className="wrap"><Blocks name="home"/></div>
    <Updates items={publications} />
    <About />
  </>;
}
