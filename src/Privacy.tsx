import { useState } from "react";
import { Settings2 } from "lucide-react";
import { route, useLanguage, useSite } from "./content";

const storageKey = "college-preferences";
const maxAge = 180 * 24 * 3600 * 1000;
type Choice = "remember" | "essential";

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && saved.until > Date.now() && ["remember", "essential"].includes(saved.mode)) {
      return saved;
    }
    localStorage.removeItem(storageKey);
    for (const key of ["language", "accessible"]) {
      const previous = localStorage.getItem(key);
      if (previous !== null) sessionStorage.setItem(key, previous);
      localStorage.removeItem(key);
    }
  } catch { /* Хранилище может быть отключено. */ }
  return null;
}
const saved = readSettings();

export function preference(key: "language" | "accessible") {
  try {
    return (saved?.mode === "remember" ? saved[key] : sessionStorage.getItem(key)) || "";
  } catch { return ""; }
}

export function useStorage(tt: boolean, accessible: boolean) {
  const [choice, setChoice] = useState<Choice | undefined>(saved?.mode);
  const [open, setOpen] = useState(!saved);
  const [error, setError] = useState(false);
  function save(mode: Choice | undefined, language: boolean, vision: boolean, until?: number) {
    const values = { language: language ? "tt" : "ru", accessible: String(vision) };
    try {
      if (mode) {
        const settings = { mode, until: until || Date.now() + maxAge };
        localStorage.setItem(storageKey, JSON.stringify(mode === "remember" ? { ...settings, ...values } : settings));
      }
      for (const [key, value] of Object.entries(values)) {
        if (mode === "remember") sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, value);
      }
    } catch { setError(true); }
  }
  return {
    choice, open, error, show: () => setOpen(true),
    change: (language: boolean, vision: boolean) => save(choice, language, vision, readSettings()?.until),
    choose(mode: Choice) {
      save(mode, tt, accessible);
      setChoice(mode);
      setOpen(false);
    },
  };
}

export function CookiePanel({ storage }: { storage: ReturnType<typeof useStorage> }) {
  const { t } = useLanguage();
  if (!storage.open) return null;
  return <aside className="cookie-panel" aria-label={t("Параметры cookie", "Cookie көйләүләре")}>
    <h2><Settings2 size={20} />{t("Настройки cookie", "Cookie көйләүләре")}</h2>
    <p>{t("Для защиты формы нужны технические cookie. С вашего разрешения сохраним язык и режим просмотра на 180 дней.",
      "Форманы саклау өчен техник cookie кирәк. Рөхсәт итсәгез, телне һәм карау режимын 180 көнгә саклыйбыз.")}{" "}
      <a href="/cookies/">{t("Подробнее", "Тулырак")}</a></p>
    <div>
      <button onClick={() => storage.choose("essential")}>{t("Только необходимые", "Кирәклеләре генә")}</button>
      <button onClick={() => storage.choose("remember")}>{t("Запомнить настройки", "Көйләүләрне саклау")}</button>
    </div>
  </aside>;
}

export function Policy({ storage }: { storage: ReturnType<typeof useStorage> }) {
  const { t } = useLanguage();
  const { contacts, blocks } = useSite();
  const operator = t("ГАПОУ «Набережночелнинский медицинский колледж»", "Яр Чаллы медицина көллияте") +
    ", 423822, " + t(contacts.address, contacts.address_tt);
  const rules = blocks.filter(b => b.key === route.split("/")[1]);
  return <article className="reading">
    {rules.map((block, i) => <section key={i}>
      <h2>{t(block.title, block.title_tt)}</h2>
      <p>{t(block.body, block.body_tt).replaceAll("{operator}", operator)}</p>
    </section>)}
    {route === "/cookies/" && <button className="btn green" onClick={storage.show}>{t("Изменить выбор", "Сайлауны үзгәртү")}</button>}
    <p>{operator} · <a href={"mailto:" + contacts.email}>{contacts.email}</a></p>
  </article>;
}
