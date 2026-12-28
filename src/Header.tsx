import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Eye, MapPin, Menu, Phone, Search, X } from "lucide-react";
import { HoverLinks, useCommandK } from "./yaps/HeaderHairline";
import { isDocuments, matches, pageUrl, useLanguage, useLinks, type Content } from "./content";

type HeaderProps = {
  content: Content;
  accessible: boolean;
  onAccessible: () => void;
  onLanguage: (tt: boolean) => void;
};

export function Header({ content, accessible, onAccessible, onLanguage }: HeaderProps) {
  const { tt, t, reduce, titleOf } = useLanguage();
  const { groups, docs, contacts, home, news, notices, legal, sitemap, partnersPage, custom, brand } = useLinks();
  const info = content.contacts;
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const nav = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [searching, setSearching] = useState(false);

  function showPanel(withSearch: boolean) {
    setActive(null);
    setQuery("");
    setSearching(withSearch);
    dialog.current?.showModal();
    if (withSearch) requestAnimationFrame(() => search.current?.focus());
  }
  useCommandK(() => showPanel(true));

  useEffect(() => {
    function closeOutside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) setActive(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && dialog.current?.open) {
        event.preventDefault();
        dialog.current.close();
        return;
      }
      if (event.key === "Escape" && active !== null) {
        nav.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setActive(null);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [active]);

  const menu = groups.filter(g => g.visible).slice(0, 3).map(({ title, links, href, key }, index) => (
    <div key={title} className="nav-item"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
      }}>
      <button onClick={() => setActive(active === index ? null : index)}
        aria-expanded={active === index} aria-controls={"group-" + index}>
        {key === "sveden" && title.startsWith("Сведения об") ? "О колледже" : title} <ChevronDown size={16} />
      </button>
      <div className="dropdown" id={"group-" + index} hidden={active !== index}>
        <a className="group-index" href={href}>{title}</a>
        {links.map(link => <a key={link.href} href={link.href} onClick={() => setActive(null)}>{link.label}</a>)}
      </div>
    </div>
  ));

  const entries = [
    home, docs, contacts, news, notices, sitemap, partnersPage, ...legal, ...custom("header"),
    ...content.pages.flatMap(p => p.attachments.map(a => ({label: titleOf(a), href: a.url}))),
    ...groups.map(group => ({ label: group.title, href: group.href })),
    ...content.pages.map(page => ({
      label: titleOf(page), href: pageUrl(page), text: t(page.body, page.body_tt),
    })),
    ...content.documents.map(doc => ({ label: titleOf(doc), href: doc.url })),
    ...content.publications.filter(item => item.kind !== "slide" && item.url)
      .map(item => ({ label: titleOf(item), href: item.url!, text: t(item.body || '',item.body_tt || '') })),
  ];
  const results = entries.filter(entry => matches(entry.label, query)
    || ("text" in entry && typeof entry.text === "string" && matches(entry.text, query)))
    .sort((a,b) => Number(matches(b.label,query)) - Number(matches(a.label,query)));
  const searchLabel = t("Поиск по сайту", "Сайтта эзләү");
  const menuLabel = t("Меню", "Меню");
  const version = accessible ? t("Обычная версия", "Гадәти версия") : t("Версия для слабовидящих", "Начар күрүчеләр өчен");
  return (
    <header>
      <a className="skip" href="#main">{t("Перейти к содержанию", "Эчтәлеккә күчү")}</a>
      <div className="utility">
        <div className="wrap">
          <a className="address" href={contacts.href}><MapPin />{t(info.address, info.address_tt)}</a>
          <a href={"tel:" + info.phone.replace(/[^+\d]/g, "")}><Phone />{info.phone}</a>
          <button className="access" onClick={onAccessible} aria-label={version} aria-pressed={accessible}>
            <Eye /><span>{version}</span>
          </button>
          <div className="languages">
            <button lang="ru" aria-pressed={!tt} onClick={() => onLanguage(false)}>РУС</button>
            <button lang="tt" aria-pressed={tt} onClick={() => onLanguage(true)}>ТАТ</button>
          </div>
        </div>
      </div>
      <div className="wrap masthead">
        <a className="brand" href="/" aria-label={t("НЧМК — главная", "ЯЧМК — баш бит")}>
          <img width="58" height="58" src="/images/badge.jpg" alt="" />
          <span>{brand ? titleOf(brand) : t("Набережночелнинский медицинский колледж", "Яр Чаллы медицина көллияте")}</span>
        </a>
        <nav ref={nav} className="desktop" aria-label={t("Основная навигация", "Төп навигация")}>
          <HoverLinks reduce={reduce} links={[...menu,
            <a href={docs.href} aria-current={isDocuments ? "page" : undefined}>{docs.label}</a>,
            <a href={contacts.href}>{contacts.label}</a>,
          ]} />
        </nav>
        <div className="tools">
          <button className="icon-btn" onClick={() => showPanel(true)} aria-label={searchLabel}><Search /></button>
          <button className="menu-btn" onClick={() => showPanel(false)} aria-label={menuLabel}>
            <Menu /><span>{menuLabel}</span>
          </button>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby="panel-title" onClick={event => {
        if (event.target === dialog.current || (event.target as Element).closest("a")) dialog.current?.close();
      }}>
        <div className="panel">
          <div className="panel-head">
            <h2 id="panel-title">{searching ? searchLabel : menuLabel}</h2>
            <button className="icon-btn" onClick={() => dialog.current?.close()} aria-label={t("Закрыть", "Ябу")}><X /></button>
          </div>
          {searching ? <>
            <label className="search-field">
              <Search />
              <input ref={search} type="search" aria-label={searchLabel} placeholder={t("Введите запрос", "Сорауны кертегез")}
                value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <p className="sr-only" role="status">{t("Найдено", "Табылды")} {results.length}</p>
            <ul className="results">
              {results.map(({ label, href }) => <li key={href + label}><a href={href}>{label}<ArrowUpRight /></a></li>)}
            </ul>
            {!results.length && <p role="status">{t("Ничего не найдено. Измените запрос.", "Бернәрсә дә табылмады. Сорауны үзгәртегез.")}</p>}
          </> : <div className="group-grid">
            <section><h3>{t("Быстрые ссылки","Тиз сылтамалар")}</h3>
              {[home, docs, contacts, news, notices, partnersPage, sitemap, ...custom("header")].map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
            </section>
            {groups.filter(g => g.visible).map(group => <section key={group.title}>
              <h3><a href={group.href}>{group.title}</a></h3>
              {group.links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
            </section>)}
          </div>}
        </div>
      </dialog>
    </header>
  );
}
