import { Suspense, cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getAllLabs, getOutline, isLessonWritten, lessonKey } from "@/lib/content";
import { getLabOutcomes, getLessonProgressMap, getTrack } from "@/lib/progress";
import { forTrack, isOptional } from "@/lib/path";
import { DeeperTag } from "@/components/course/deeper-tag";
import { AgentTag, LabTag } from "@/components/course/lab-tag";
import { OtherAgents } from "@/components/course/other-agents";
import { HudFrame, TickRail } from "@/components/ui/panel";
import { Icon } from "@/components/ui/icon";
import "./labs.css";

export const metadata: Metadata = { title: "Agent labs" };

type Labs = Awaited<ReturnType<typeof getAllLabs>>;
type Groups = ReturnType<typeof byModule>;
type Outcome = "worked" | "partly" | "failed" | "skipped";
type LabState = "done" | "started" | "ahead";
/** Per lab id: its state and, once reflected on, the latest check-back outcome. */
type Progress = Map<string, { state: LabState; outcome?: Outcome }>;

const OUTCOME: Record<Outcome, string> = {
  worked: "It worked",
  partly: "Partly",
  failed: "It went sideways",
  skipped: "Skipped",
};

const STATE: Record<LabState, string> = { done: "Done", started: "In progress", ahead: "Not started" };

/** One read of reflections and lesson progress per request, shared by the header and the list. */
const labProgress = cache(async (labs: Labs): Promise<Progress> => {
  const [outcomes, lessons] = await Promise.all([getLabOutcomes(), getLessonProgressMap()]);
  return new Map(
    labs.map(({ module, lesson, lab }) => {
      const outcome = outcomes.get(lab.id);
      const started = lessons[lessonKey(module.id, lesson.slug)];
      const state: LabState = outcome ? "done" : started ? "started" : "ahead";
      return [lab.id, { state, outcome }];
    }),
  );
});

/** Labs grouped by module, in course order. */
function byModule(labs: Labs) {
  const groups: { module: Labs[number]["module"]; items: Labs }[] = [];
  for (const l of labs) {
    const g = groups.at(-1);
    if (g?.module.id === l.module.id) g.items.push(l);
    else groups.push({ module: l.module, items: [l] });
  }
  return groups;
}

export default async function LabsPage() {
  const all = await getAllLabs();
  const labs = all.filter((l) => isLessonWritten(l.module.id, l.lesson.slug));
  const planned = all.length - labs.length;
  const groups = byModule(labs);
  const minutes = labs.reduce((s, l) => s + l.lab.minutes, 0);
  return (
    <div className="labs">
      <HudFrame grid className="labs-head">
        <span aria-hidden className="micro labs-micro">
          Lab index // {labs.length}
        </span>
        <div className="labs-id">
          <h1 className="labs-title">Agent labs</h1>
          <p className="labs-summary">
            Hands-on labs you run with an AI agent on your computer, or some of them in any chatbot. We use Claude Code, and{" "}
            <a href="#other-agents">many of them work in other agents too</a>. Each one says where to run it.
          </p>
          <p className="labs-summary nolabs-only">
            You said you can&apos;t run a terminal. Labs with a chatbot version show you that one, and lessons hide the others. You can change that in <Link href="/settings">Settings</Link>.
          </p>
          <ul className="labs-stats">
            <li>
              <span className="num">{labs.length}</span> labs
            </li>
            <li>
              <span className="num">{groups.length}</span> modules
            </li>
            <li>
              <span className="num">~{Math.round(minutes / 6) / 10} h</span>
            </li>
          </ul>
        </div>
        <div className="labs-prog">
          <Suspense fallback={<TickRail lit={0} className="labs-rail" />}>
            <HeaderProgress labs={labs} />
          </Suspense>
        </div>
      </HudFrame>

      <Suspense fallback={<LabGroups groups={groups} />}>
        <LabGroupsWithProgress labs={labs} groups={groups} />
      </Suspense>
      <OtherAgents any={labs.filter((l) => l.lab.agent === "any").length} total={labs.length} />
      {planned > 0 && (
        <p className="labs-later">
          <span className="num">{planned}</span> more labs are coming later, with lessons that aren&apos;t written yet.
        </p>
      )}
    </div>
  );
}

async function HeaderProgress({ labs }: { labs: Labs }) {
  const progress = await labProgress(labs);
  const done = [...progress.values()].filter((p) => p.state === "done").length;
  return (
    <>
      <TickRail lit={labs.length ? done / labs.length : 0} className="labs-rail" />
      <p className="labs-progress">
        <span className="num">
          {done}/{labs.length}
        </span>{" "}
        labs done
      </p>
    </>
  );
}

async function LabGroupsWithProgress({ labs, groups }: { labs: Labs; groups: Groups }) {
  const [progress, outline, track] = await Promise.all([labProgress(labs), getOutline(), getTrack()]);
  const optional = new Set(forTrack(outline, track).filter(isOptional).map((l) => l.key));
  return <LabGroups groups={groups} progress={progress} optional={optional} />;
}

function LabGroups({ groups, progress, optional }: { groups: Groups; progress?: Progress; optional?: Set<string> }) {
  return (
    <div className="labs-groups">
      {groups.map(({ module, items }) => {
        const done = progress && items.filter((l) => progress.get(l.lab.id)?.state === "done").length;
        return (
          <section key={module.id} className="hud-panel labs-group" aria-labelledby={`labs-${module.id}`}>
            <div className="labs-group-head">
              <h2 id={`labs-${module.id}`} className="hud-title labs-group-t">
                <span className="num">{module.code}</span> {module.title}
              </h2>
              {done !== undefined && (
                <span className="labs-group-meta">
                  <span className="num">
                    {done}/{items.length}
                  </span>{" "}
                  done
                </span>
              )}
            </div>
            <ol className="labs-rows">
              {items.map(({ lesson, lab }) => {
                const p = progress?.get(lab.id);
                return (
                  <li key={lab.id}>
                    <Link href={`/m/${module.id}/${lesson.slug}`} className="labs-row" data-state={p?.state}>
                      <span aria-hidden className="labs-dia" />
                      <span className="num labs-code">
                        {module.code}.{module.lessons.indexOf(lesson) + 1}
                      </span>
                      <span className="labs-body">
                        <span className="labs-t">{lab.title}</span>
                        <span className="labs-meta">
                          {(lesson.deeper || optional?.has(lessonKey(module.id, lesson.slug))) && <DeeperTag />}
                          <LabTag where={lab.where} agent={lab.agent} />
                          {lab.where !== "chat" && <AgentTag agent={lab.agent} />}
                          <span className="num labs-min">~{lab.minutes} min</span>
                          {!lab.chat && <span className="labs-min nolabs-only">Hidden in the lesson</span>}
                        </span>
                      </span>
                      <span className="labs-st">
                        {p && (
                          <span className="labs-state">
                            {p.state === "done" ? (
                              <Icon name="ok" className="size-3.5" />
                            ) : (
                              <span
                                aria-hidden
                                className={`glyph size-3.5 ${p.state === "started" ? "glyph-circle-dot" : "glyph-circle"}`}
                              />
                            )}
                            {STATE[p.state]}
                          </span>
                        )}
                        {p?.outcome && (
                          <span className="labs-out" data-outcome={p.outcome}>
                            <span className="sr-only">Reflection: </span>
                            {OUTCOME[p.outcome]}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
