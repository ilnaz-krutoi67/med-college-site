import { useSite, useLanguage } from "./content";

export function Blocks({ name }: { name: string }) {
  const { blocks } = useSite();
  const { t, titleOf } = useLanguage();
  return <>{blocks.filter(b => b.key === name).map((b,i) => (
    <section key={i} className="reading editorial">
      <h2>{titleOf(b)}</h2>
      <p>{t(b.body,b.body_tt)}</p>
    </section>
  ))}</>;
}
