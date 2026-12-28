import { useEffect, useRef, useState, type FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { useLanguage, useSite } from "./content";

type Challenge = { question: string; nonce: string; csrf: string };

export function Contact() {
  const { t } = useLanguage();
  const { contacts: info, preview } = useSite();
  const [challenge, setChallenge] = useState<Challenge>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const consent = useRef<HTMLInputElement>(null);
  async function refresh() {
    if (consent.current) consent.current.checked = false;
    setChallenge(undefined);
    try {
      const response = await fetch("/api/challenge/", { cache: "no-store" });
      if (!response.ok) throw Error();
      setChallenge(await response.json());
    } catch { setStatus("unavailable"); }
  }
  useEffect(() => { void refresh(); }, []);
  const messages: Record<string, string> = {
    changed: t("Условия изменились. Прочитайте их ещё раз и подтвердите согласие.", "Шартлар үзгәрде. Кабат укыгыз һәм ризалыгыгызны раслагыз."),
    unavailable: t("Проверка недоступна. Обновите пример или свяжитесь по телефону.", "Тикшерү эшләми. Мисалны яңартыгыз яки шалтыратыгыз."),
    captcha: t("Ответ неверный или устарел. Решите новый пример.", "Җавап ялгыш яки вакыты чыккан. Яңа мисалны чишегез."),
    fields: t("Проверьте поля и согласие.", "Кырларны һәм ризалыкны тикшерегез."),
    limit: t("Много запросов. Повторите через пять минут.", "Биш минуттан кабатлагыз."),
    sent: t("Сообщение отправлено.", "Хәбәр җибәрелде."),
    preview: t("Проверка пройдена. В режиме предпросмотра письма не отправляются.", "Тикшерү үтте. Алдан карау режимында хатлар җибәрелми."),
    error: t("Отправка не подтверждена. Свяжитесь с колледжем по телефону или почте.", "Хат җибәрү расланмады. Көллияткә шалтыратыгыз яки хат языгыз."),
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge || busy) return;
    const form = event.currentTarget;
    const params = new URLSearchParams();
    new FormData(form).forEach((value,key) => params.set(key,String(value)));
    params.set("nonce", challenge.nonce);
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/feedback/", {
        method: "POST", headers: { "X-CSRFToken": challenge.csrf }, body: params,
      });
      const result = await response.json();
      if (response.ok) {
        setStatus(result.preview ? "preview" : "sent");
        form.reset();
      } else setStatus(result.error in messages ? result.error : "error");
    } catch { setStatus("error"); }
    await refresh();
    setBusy(false);
  }
  return <div className="contact-grid">
    <article className="reading">
      <a className="contact-phone" href={"tel:"+info.phone.replace(/[^+\d]/g,"")}>{info.phone}</a>
      <p><a href={"mailto:"+info.email}>{info.email}</a></p>
      <p>423822, {t(info.address,info.address_tt)}<br/>{t(info.hours,info.hours_tt)}</p>
      <a href="https://edu.tatar.ru/n_chelny/page822816.htm">{t("Колледж на портале edu.tatar.ru","Көллият edu.tatar.ru порталында")}</a>
      <h2>{t("Администрация и отделы","Җитәкчелек һәм бүлекләр")}</h2>
      <p>{t("Код города", "Шәһәр коды")} +7 (8552)</p>
      <p>{t(info.departments, info.departments_tt)}</p>
      <a href="/sveden/staff/">{t("Руководство и преподаватели","Җитәкчелек һәм укытучылар")}</a>
    </article>
    <form className="feedback" onSubmit={submit}>
      <h2>{t("Задать вопрос", "Сорау бирү")}</h2>
      {preview && <p>{t("Предпросмотр. Форма проверяет данные без отправки письма.", "Алдан карау. Форма хат җибәрмичә мәгълүматны тикшерә.")}</p>}
      <label>{t("Имя","Исем")}<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>{t("Электронная почта","Электрон почта")}<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>{t("Тема","Тема")}<select name="topic" required defaultValue="">
        <option value="" disabled>{t("Выберите тему","Теманы сайлагыз")}</option>
        <option value="admission">{t("Поступление","Кабул итү")}</option><option value="study">{t("Учёба","Уку")}</option>
        <option value="documents">{t("Документы","Документлар")}</option><option value="other">{t("Другое","Башка")}</option>
      </select></label>
      <label>{t("Сообщение","Хәбәр")}<textarea name="message" rows={4} maxLength={3000} required /></label>
      <div className="captcha">
        <label>{challenge?.question || "…"} = <input name="answer" key={challenge?.nonce} required inputMode="numeric" maxLength={2} pattern="[0-9]+" /></label>
        <button type="button" className="icon-btn" aria-label={t("Новый пример","Яңа мисал")} disabled={busy} onClick={() => {setStatus(""); void refresh();}}><RefreshCw size={18}/></button>
      </div>
      <label className="agree"><input ref={consent} type="checkbox" required name="consent" value="yes"/>
        <span>{t("Даю ", "Шәхси мәгълүматымны эшкәртүгә ")}<a target="_blank" rel="noopener" href="/consent/">{t("согласие на обработку персональных данных","ризалык бирәм")}</a></span>
      </label>
      <a target="_blank" rel="noopener" href="/privacy/">{t("Политика обработки данных","Мәгълүмат эшкәртү сәясәте")}</a>
      <button className="btn green" disabled={!challenge || busy}>{busy ? "…" : preview ? t("Проверить форму","Форманы тикшерү") : t("Отправить","Җибәрү")}</button>
      <p role="status">{messages[status]}</p>
    </form>
  </div>;
}
