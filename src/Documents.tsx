import { Blocks } from "./Blocks";
import { useState } from "react";
import { ArrowUpRight, ChevronRight, Download, FileText, Search, X } from "lucide-react";
import { AccordionIndex } from "./yaps/AccordionIndex";
import { localActs, matches, useLanguage, useLinks, type CollegeDocument } from "./content";

function FileList({ files }: { files: CollegeDocument[] }) {
  const { t, titleOf } = useLanguage();
  return <ul className="file-list">
    {files.map(file => (
      <li key={file.url}>
        <a className="file" href={file.url} target="_blank" rel="noreferrer">
          <FileText />
          <span>{titleOf(file)}
            <small>PDF {file.size && " · " + (file.size / 1048576).toFixed(file.size < 1048576 ? 2 : 1).replace(".", ",") + " МБ"}</small>
          </span>
        </a>
        <a className="download" href={file.download || file.url} download aria-label={t("Скачать ", "Йөкләү ") + titleOf(file)}>
          <Download size={19} /><span>{t("Скачать", "Йөкләү")}</span>
        </a>
      </li>
    ))}
  </ul>;
}

export function Documents({ files }: { files: CollegeDocument[] }) {
  const { t, reduce, titleOf } = useLanguage();
  const { docs, home, facts, groupFor } = useLinks();
  const [query, setQuery] = useState("");
  const categories = [
    { id: "basic", question: t("Основные документы", "Төп документлар") },
    { id: "local", question: t("Локальные нормативные акты", "Локаль норматив актлар") },
    { id: "reports", question: t("Отчёты", "Хисаплар") },
  ];
  const groups = categories.map(group => ({ ...group, files: files.filter(file => file.category === group.id) }))
    .filter(group => group.files.length);
  const results = files.filter(file => matches(titleOf(file), query));
  const placeholder = t("Поиск по названию", "Исем буенча эзләү");
  return (
    <div className="wrap documents">
      <nav className="crumbs" aria-label={t("Путь к странице", "Биткә юл")}>
        <a href={home.href}>{home.label}</a><ChevronRight />
        <a href={groupFor('sveden').href}>{t("Сведения об образовательной организации", "Белем бирү оешмасы турында мәгълүмат")}</a>
        <ChevronRight /><span>{docs.label}</span>
      </nav>
      <h1>{docs.label}</h1>
      <Blocks name="documents"/>
      <div className="document-layout">
        <div>
          <div className="search-field">
            <Search /><input type="text" aria-label={placeholder} placeholder={placeholder}
              value={query} onChange={event => setQuery(event.target.value)} />
            {query && <button aria-label={t("Очистить", "Чистарту")} onClick={() => setQuery("")}><X /></button>}
          </div>
          <div hidden={!!query.trim()}>
            <AccordionIndex reduce={reduce} items={groups.map(group => ({
              ...group, answer: <FileList files={group.files} />,
            }))} />
          </div>
          {query.trim() && <FileList files={results} />}
          {!results.length && <p role="status">{t("Документы не найдены.", "Документлар табылмады.")}</p>}
        </div>
        <aside>
          <h2>{t("По теме", "Тема буенча")}</h2>
          <p>{t("Полный перечень локальных актов и сведения о колледже доступны на официальном сайте.",
            "Локаль актларның тулы исемлеге һәм көллият турында мәгълүмат рәсми сайтта бар.")}</p>
          <a href={localActs}>{t("Все локальные акты", "Барлык локаль актлар")}<ArrowUpRight /></a>
          <a href={facts.href}>{facts.label}<ArrowUpRight /></a>
        </aside>
      </div>
    </div>
  );
}
