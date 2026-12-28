import { createContext, useContext } from "react";

export type Publication = {
  title: string;
  title_tt: string;
  id: number;
  body?: string;
  body_tt?: string;
  source?: string;
  kind: "slide" | "news" | "notice";
  date?: string;
  cover?: string;
  url?: string;
  label?: string;
  label_tt?: string;
};

export type CollegeDocument = {
  id: number;
  title: string;
  title_tt: string;
  category: "basic" | "local" | "reports";
  url: string;
  download?: string;
  size?: number;
};

type Named = { title: string; title_tt: string };
export type Page = Named & {
  id: number; slug: string; section: string; body: string; body_tt: string;
  position: number;
  attachments: (Named & { id: number; url: string; size: number; extension: string })[];
  links: (Link & { label_tt: string })[]; in_menu: boolean; documents: number[];
};
export type Contacts = {
  phone: string; email: string; address: string; address_tt: string;
  hours: string; hours_tt: string; departments: string; departments_tt: string;
};
export type Content = {
  publications: Publication[]; documents: CollegeDocument[]; pages: Page[];
  sections: (Named & {key: string; in_menu: boolean; position: number})[];
  labels: (Named & {key: string})[];
  blocks: (Named & {key: string; body: string; body_tt: string; position: number})[];
  links: (Named & {section: string; url: string; position: number})[];
  partners: (Named & {url: string})[]; contacts: Contacts; preview: boolean;
};
export const Site = createContext<Content | null>(null);
export function useSite() {
  const site = useContext(Site);
  if (!site) throw new Error("Missing site data");
  return site;
}
export const sections = [
  ["sveden", "О колледже", "Көллият турында"],
  ["admission", "Абитуриентам", "Абитуриентларга"],
  ["students", "Студентам", "Студентларга"],
  ["accreditation", "Аккредитация", "Аккредитация"],
  ["career", "Трудоустройство", "Эшкә урнашу"],
  ["dpo", "Слушателям ОДПО", "Өстәмә белем алучыларга"],
  ["teachers", "Педагогам", "Укытучыларга"],
  ["skills", "Конкурсы и чемпионаты", "Бәйгеләр һәм чемпионатлар"],
  ["campus", "Воспитательная работа", "Тәрбия эше"],
];
export const pageUrl = (page: Page) => "/" + page.section + "/" + page.slug + "/";
export const route = location.pathname.replace(/\/?$/, "/");
export const newsPage = "/news/";
export const noticesPage = "/announcements/";
export const publicPages = [
  ["/terms/", "Пользовательское соглашение", "Кулланучы килешүе"],
  ["/privacy/", "Политика обработки персональных данных", "Шәхси мәгълүмат эшкәртү сәясәте"],
  ["/cookies/", "Файлы cookie", "Cookie файллары"],
  ["/consent/", "Согласие на обработку персональных данных", "Шәхси мәгълүмат эшкәртүгә ризалык"],
];
export type Link = { label: string; href: string };
export const Preferences = createContext({ tt: false, reduce: false });
export const isDocuments = /^\/(documents|sveden\/document)\/?$/.test(location.pathname);

export function useLanguage() {
  const { tt, reduce } = useContext(Preferences);
  const t = (ru: string, tat: string) => tt ? tat : ru;
  const titleOf = (item: Named) => t(item.title, item.title_tt);
  return { tt, reduce, t, titleOf };
}

export const official = "https://www.nabmedkoll.ru/index.php/";
export const localActs = official + "svedeniya-ob-obrazovatelnoj-organizaczii/dokumenty/lokalnye-normativnye-akty";

export function useLinks() {
  const { t, titleOf } = useLanguage();
  const { pages, sections: menu, labels, links, blocks } = useSite();
  const link = (ru: string, tt: string, href: string) => {
    const name = labels.find(l => l.key === (href.split("/")[1] || "home"));
    return { label: name ? titleOf(name) : t(ru, tt), href };
  };
  const home = link("Главная", "Баш бит", "/");
  const docs = link("Документы", "Документлар", "/documents/");
  const contacts = link("Контакты", "Элемтә", "/contacts/");
  const news = link("Новости", "Яңалыклар", newsPage);
  const notices = link("Объявления", "Белдерүләр", noticesPage);
  const sitemap = link("Карта сайта", "Сайт картасы", "/sitemap/");
  const partnersPage = link("Учредители и партнёры", "Гамәлгә куючы һәм партнёрлар", "/partners/");
  const custom = (key: string) => links.filter(l => l.section === key)
    .map(l => ({ label: titleOf(l), href: l.url, position: l.position }));
  const groups = menu.map(item => {
    const key = item.key;
    const items = pages.filter(page => page.section === key && page.in_menu)
      .map(page => ({ label: titleOf(page), href: pageUrl(page), position: page.position }));
    if (key === "sveden") items.push({...docs, position: 5});
    return {
      title: titleOf(item), href: "/" + key + "/", key, visible: item.in_menu,
      links: [...items, ...custom(key)].sort((a,b) => a.position - b.position),
    };
  });
  const groupFor = (key: string) => groups.find(g => g.key === key)!;
  const forPage = (id: number, fallback: number) => {
    const page = pages.find(item => item.id === id);
    const group = groupFor(sections[fallback][0]);
    return page ? { label: titleOf(page), href: pageUrl(page) } : { label: group.title, href: group.href };
  };
  return {
    home, docs, contacts, groups, news, notices, sitemap, forPage, partnersPage, custom, groupFor,
    brand: blocks.find(b => b.key === "brand"),
    facts: forPage(3, 0), schedule: forPage(28, 2), library: forPage(35, 2),
    apply: link("Приёмная комиссия", "Кабул итү комиссиясе", "/admission/"),
    legal: publicPages.map(([href, ru, tt]) => link(ru, tt, href)),
  };
}

export function matches(text: string, query: string) {
  const normalize = (value: string) => value.toLocaleLowerCase().replaceAll("ё", "е");
  return normalize(query.trim()).split(/\s+/).every(word => normalize(text).includes(word));
}
