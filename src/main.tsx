import { useState, useLayoutEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { useReducedMotion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { Header } from "./Header";
import { FooterWordmark } from "./yaps/FooterWordmark";
import { CookiePanel, preference, useStorage } from "./Privacy";
import { Preferences, Site, route, isDocuments, useLanguage, useLinks, useSite, type Content } from "./content";
import "@fontsource-variable/onest";
import "@fontsource-variable/manrope";
import "./style.css";
import "./pages.css";

const Pages = lazy(() => import("./Pages").then(m => ({ default: m.Pages })));
const Home = lazy(() => import("./Home").then(m => ({ default: m.Home })));
const Documents = lazy(() => import("./Documents").then(m => ({ default: m.Documents })));

function Footer({ settings }: { settings: () => void }) {
  const { t, reduce, titleOf } = useLanguage();
  const { contacts: info, partners } = useSite();
  const { groupFor, docs, contacts, news, notices, legal, sitemap, partnersPage, custom, brand } = useLinks();
  return <footer id="contacts">
    <div className="wrap">
      <div className="footer-grid">
        <section>
          <h2><a href={contacts.href}>{contacts.label}</a></h2>
          <a className="phone" href={"tel:"+info.phone.replace(/[^+\d]/g,"")}>{info.phone}</a>
          <a href={"mailto:"+info.email}>{info.email}</a>
          <p>423822, {t(info.address,info.address_tt)}</p>
          <p>{t(info.hours,info.hours_tt)}</p>
        </section>
        <section>
          <h3>{t("Колледж", "Көллият")}</h3>
          <a href={groupFor('sveden').href}>{groupFor('sveden').title}</a>
          {[docs,news,notices,sitemap,...custom('footer')].map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
        </section>
        <section>
          <h3><a href={partnersPage.href}>{partnersPage.label}</a></h3>
          {partners.map(p=><a key={p.url} href={p.url}>{titleOf(p)}</a>)}
          <div className="social">
            {custom("social").map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
          </div>
        </section>
        <a className="up" href="#root" aria-label={t("Наверх", "Өскә")}><ArrowUp /></a>
      </div>
      <div className="legal-links">
        {legal.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}
        <button onClick={settings}>{t("Настройки cookie","Cookie көйләүләре")}</button>
      </div>
      {brand && <p>© {new Date().getFullYear()} {t(brand.body,brand.body_tt)} «{titleOf(brand)}»</p>}
      <FooterWordmark text={t("НЧМК", "ЯЧМК")} reduce={reduce} />
    </div>
  </footer>;
}

function App({ content }: { content: Content }) {
  const [tt, setTT] = useState(preference("language") === "tt");
  const [accessible, setAccessible] = useState(preference("accessible") === "true");
  const storage = useStorage(tt, accessible);
  const reduce = !!useReducedMotion() || accessible;
  useLayoutEffect(() => {
    document.documentElement.lang = tt ? "tt" : "ru";
    document.documentElement.classList.toggle("accessible", accessible);
    const college = tt ? "Яр Чаллы медицина көллияте" : "Набережночелнинский медицинский колледж";
    document.title = isDocuments ? (tt ? "Документлар" : "Документы") + " — " + college : college;
  }, [tt, accessible]);
  return <Site.Provider value={content}><Preferences.Provider value={{ tt, reduce }}>
    <Header content={content} accessible={accessible}
      onAccessible={() => {storage.change(tt,!accessible); setAccessible(!accessible);}}
      onLanguage={value => {storage.change(value,accessible); setTT(value);}} />
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<div className="wrap section" role="status">{tt ? "Йөкләнә…" : "Загрузка…"}</div>}>
        {isDocuments ? <Documents files={content.documents}/> : route === "/"
          ? <Home publications={content.publications}/> : <Pages storage={storage}/>}
      </Suspense>
    </main>
    <Footer settings={storage.show} />
    <CookiePanel storage={storage}/>
    {storage.error && <p role="status">{tt ? "Көйләүләр сакланмады" : "Браузер заблокировал сохранение настроек"}</p>}
  </Preferences.Provider></Site.Provider>;
}

const root = createRoot(document.getElementById("root")!);
async function start() {
  try {
    const response = await fetch("/data.json");
    if (!response.ok) throw new Error(String(response.status));
    const data: Content = await response.json();
    if (!data.pages) throw new Error("Django backend unavailable");
    for (const item of data.publications) {
      if (item.kind !== "slide") {
        item.source = item.url;
        item.url = "/" + (item.kind === "news" ? "news" : "announcements") + "/" + item.id + "/";
      } else if (item.url?.endsWith("/studentu/raspisanie-zanyatij")) {
        item.url = "/students/schedule/";
      }
    }
    root.render(<App content={data} />);
  } catch {
    const tt = preference("language") === "tt";
    root.render(<main className="wrap section">
      <h1>{tt ? "Битне йөкләп булмады" : "Не удалось загрузить страницу"}</h1>
      <button className="btn green" onClick={start}>{tt ? "Кабатлап карау" : "Повторить"}</button>
    </main>);
  }
}
void start();
