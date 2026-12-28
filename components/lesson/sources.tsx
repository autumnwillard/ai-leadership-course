import { getFacts } from "@/lib/facts";
import { lessonSources, type SourceRef } from "@/lib/sources";

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

/** "Where this comes from", at the end of each lesson. Built from the lesson's `sources` in module.yaml. */
export async function Sources({ refs }: { refs: SourceRef[] }) {
  const facts = await getFacts();
  const sources = lessonSources(refs, facts);
  // The oldest check, so the date is true of every link.
  const checked = facts.filter((f) => refs.some((r) => r.fact === f.id)).map((f) => f.checked).sort()[0];
  return (
    <section className="lsn-src" aria-labelledby="lsn-src-h">
      <h2 id="lsn-src-h">Where this comes from</h2>
      {sources.length > 0 && (
        <ul>
          {sources.map((s) => (
            <li key={s.href}>
              <a href={s.href}>{s.title}</a> <span className="lsn-src-site">{s.press ? `${s.site}, not the original source` : s.site}</span>
              {s.supports.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </li>
          ))}
        </ul>
      )}
      <p className="lsn-src-note">
        {sources.length > 0
          ? `We last checked these pages on ${day.format(new Date(checked))}, and they may have changed since. The example companies and people are made up, and advice without a source is our own.`
          : "This lesson doesn't rely on outside sources. The example companies and people are made up, and the advice is our own."}
      </p>
    </section>
  );
}
