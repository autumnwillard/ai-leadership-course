import { InlineText } from "@/components/lesson/inline-text";
import { CHECKED, OTHER_AGENTS, THINGS } from "@/lib/other-agents";

/** "The same thing in other agents", at the end of /labs. One block per agent, so nothing scrolls sideways on a phone. */
export function OtherAgents({ any, total }: { any: number; total: number }) {
  return (
    <section id="other-agents" className="hud-panel labs-group labs-other" aria-labelledby="other-agents-t">
      <div className="labs-group-head">
        <h2 id="other-agents-t" className="hud-title labs-group-t">
          Using a different agent
        </h2>
      </div>
      <div className="labs-other-body">
        <p>
          <span className="num">{any}</span> of the <span className="num">{total}</span> labs say “Any agent”. You can do those with any agent that
          opens files and runs commands on your computer. Open “Using a desktop app, or a different agent?” in the lab for its setup command. The
          other labs are about something Claude Code does, and each of them says which part carries over.
        </p>
        <p>
          The labs use Claude Code&apos;s words for things. Here&apos;s what to look for in other agents, from their makers&apos; own
          instructions in {CHECKED}. These products change often. We wrote the labs for Claude Code in a terminal and tried them there. We
          haven&apos;t run them in the agents below, so you may need to adjust a step.
        </p>
        <div className="labs-other-grid">
          {OTHER_AGENTS.map((a) => (
            <section key={a.name} aria-label={a.name}>
              <h3>{a.name}</h3>
              <dl>
                {THINGS.map((t) => (
                  <div key={t.id}>
                    <dt>{t.label}</dt>
                    <dd>
                      <InlineText>{a.does[t.id]}</InlineText>
                    </dd>
                  </div>
                ))}
              </dl>
              <a href={a.docs}>
                Instructions<span className="sr-only"> for {a.name}</span>
              </a>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
