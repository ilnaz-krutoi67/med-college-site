import { Blocks } from "./Blocks";
import { useEffect } from "react";
import { ArrowUpRight, ArrowRight, ChevronRight } from "lucide-react";
import { useLinks, useLanguage, useSite, pageUrl, route, type Link } from "./content";
import { Policy, type useStorage } from "./Privacy";
import { Contact } from "./Contact";
import { Updates } from "./Home";

function Links({ items }: { items: Link[] }) {
  return <div className="resource-list">{items.map(({label,href}) =>
    <a key={href+label} href={href}>{label}{href.startsWith("/") ? <ArrowRight/> : <ArrowUpRight/>}</a>)}</div>;
}

export function Pages({ storage }: { storage: ReturnType<typeof useStorage> }) {
  const { pages, publications, documents, partners } = useSite();
  const { groups, news, notices, legal, sitemap, contacts, home, docs, partnersPage } = useLinks();
  const { t, titleOf } = useLanguage();
  const [,section,id] = route.split("/");
  const group = groups.find(g => g.key === section);
  const page = pages.find(item => pageUrl(item) === route);
  const archive = section === "news" ? news : section === "announcements" ? notices : undefined;
  const post = archive && publications.find(item => item.url === route);
  const policy = legal.find(link => link.href === route);
  const fixed = [contacts,sitemap,archive,policy,partnersPage].find(link => link?.href === route);
  const heading = page || post;
  const title = heading ? titleOf(heading) : fixed?.label || (!id && group?.title) || t("Страница не найдена","Бит табылмады");
  useEffect(() => { document.title = title + t(" — НЧМК"," — ЯЧМК"); }, [title, t]);
  const allGroups = groups.map(g => ({
    ...g, links: [...g.links, ...pages.filter(p => p.section === g.key && !p.in_menu)
      .map(p => ({label: titleOf(p), href: pageUrl(p)}))],
  }));
  const materials = page?.links.filter(link => !page.attachments.some(file =>
    file.title === link.label && file.title_tt === link.label_tt))
    .map(link => ({label:t(link.label,link.label_tt),href:link.href})) || [];
  for (const doc of documents) if (page?.documents?.includes(doc.id)) materials.push({label:titleOf(doc),href:doc.url});
  for (const file of page?.attachments || []) {
    const size = file.size < 1048576 ? Math.ceil(file.size / 1024) + " КБ" : (file.size / 1048576).toFixed(1) + " МБ";
    const format = " · " + file.extension.toUpperCase();
    const suffix = titleOf(file).endsWith(format) ? "" : format;
    materials.push({label: titleOf(file) + suffix + " · " + size, href:file.url});
  }
  if (post?.source) materials.push({label:t("Материалы публикации","Язма материаллары"),href:post.source});
  const parent = group ? {href:group.href,label:group.title} : archive;
  return <div className="wrap inside">
    <nav className="crumbs" aria-label={t("Путь к странице","Биткә юл")}><a href="/">{home.label}</a>
      {parent && heading && <><ChevronRight/><a href={parent.href}>{parent.label}</a></>}
      <ChevronRight/><span>{title}</span>
    </nav>
    <h1>{title}</h1>
    {!id && !policy && <Blocks name={section}/>}
    {route === partnersPage.href && <Links items={partners.map(p => ({label:titleOf(p),href:p.url}))}/>}
    {heading && <div className="article-grid">
      <article className="reading">
        {post?.cover && <img className="article-cover" src={post.cover} alt="" />}
        {post?.date && <time>{post.date.split("-").reverse().join(".")}</time>}
        {t(heading.body || "",heading.body_tt || "").split(/\n\n+/).map((text,i) => <p key={i}>{text}</p>)}
        <Links items={materials}/>
      </article>
      <aside className="related"><h2>{parent?.label}</h2>
        <Links items={(group?.links || publications.filter(item=>item.kind===post?.kind)
          .map(item=>({label:titleOf(item),href:item.url!}))).filter(link=>link.href!==route)} />
      </aside>
    </div>}
    {group && !id && <Links items={group.links} />}
    {archive && !id && <Updates archive={section==="news"?"news":"notice"} items={publications}/>}
    {policy && <Policy storage={storage}/>}
    {route === contacts.href && <Contact/>}
    {route === sitemap.href && <div className="site-map">
      <section><h2>{t("Основные разделы","Төп бүлекләр")}</h2><Links items={[home,docs,news,notices,contacts,partnersPage,...legal]}/></section>
      {[news,notices].map(archive => <section key={archive.href}><h2><a href={archive.href}>{archive.label}</a></h2>
        <Links items={publications.filter(p=>p.url?.startsWith(archive.href)).map(p=>({label:titleOf(p),href:p.url!}))}/>
      </section>)}
      {allGroups.map(g=><section key={g.key}><h2><a href={g.href}>{g.title}</a></h2><Links items={g.links}/></section>)}
    </div>}
    {!fixed && !heading && !(group && !id) && <Links items={[home,sitemap]}/>}
  </div>;
}
