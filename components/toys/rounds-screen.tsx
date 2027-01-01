import { HOMES, listed, nameOf, type Home, type Tool } from "./rounds-model";

const LAST_WEEKS = [14, 15, 13, 16, 15];
type Live = {
  ticks: string[];
  opened: string[];
  query: string;
  onQuery: (q: string) => void;
  onTick: (h: Home) => void;
  onNote: (h: Home) => void;
};

/** The learner's pickup page, drawn from what they've told the agent so far. Without `live` it's a still picture. */
export function RoundsScreen({ tool, live, label, showChanges }: { tool: Tool; live?: Live; label: string; showChanges?: boolean }) {
  const isNew = (c: string) => (showChanges && tool.changed.includes(c)) || undefined;
  const ticks = live?.ticks ?? HOMES.filter((h) => h.been).map((h) => h.last);
  const rows = listed(tool).filter((h) => h.last.toLowerCase().startsWith((live?.query ?? "").trim().toLowerCase()));
  const inner = (
    <>
      <p className="rd-top">Box pickup</p>
      {tool.panels.length > 0 && (
        <div className="rd-panels" data-new={isNew("panels")}>
          {tool.panels.map((p) =>
            p === "weather" ? (
              <p key={p} className="rd-weather">
                <b className="num">11°</b> Good morning! Light rain until noon.
              </p>
            ) : p === "weeks" ? (
              <div key={p} className="rd-chart" role="img" aria-label="Chart: about 15 boxes collected each week">
                {LAST_WEEKS.map((n, i) => (
                  <i key={i} style={{ height: `${(n / 16) * 100}%` }} />
                ))}
              </div>
            ) : (
              <p key={p} className="rd-left">
                <b className="num">{HOMES.length - ticks.length}</b> boxes left
              </p>
            ),
          )}
        </div>
      )}
      {tool.find && (
        <label className="rd-find" data-new={isNew("search")}>
          <span>Last name</span>
          {live ? <input type="text" value={live.query} autoComplete="off" onChange={(e) => live.onQuery(e.target.value)} /> : <i />}
        </label>
      )}
      <ul className="rd-list" tabIndex={live ? 0 : undefined} aria-label={live ? "Families" : undefined} data-new={isNew("rows") || isNew("search")}>
        {rows.map((h) => {
          const on = ticks.includes(h.last);
          const open = live?.opened.includes(h.last);
          return (
            <li key={h.last} data-on={on || undefined}>
              <span className="rd-name">
                {nameOf(h)}
                {h.note && (tool.eggs || open) && (
                  <b className="rd-note" data-new={isNew("notes")}>
                    No eggs (allergy)
                  </b>
                )}
              </span>
              {h.note && !tool.eggs && !open && (
                <Press live={live} className="rd-i" label={`Note for ${nameOf(h)}`} onClick={() => live?.onNote(h)} isNew={isNew("icons")}>
                  i
                </Press>
              )}
              <Press live={live} className="rd-tick" label={`${on ? "Collected" : "Mark as collected"}: ${nameOf(h)}`} onClick={() => live?.onTick(h)} done={on}>
                {on ? "✓" : "Collected"}
              </Press>
            </li>
          );
        })}
        {rows.length === 0 && <li>No names start with that.</li>}
      </ul>
      {(isNew("ticks") || isNew("popup")) && (
        <p className="rd-foot" data-new>
          {isNew("ticks") ? "All ticks saved" : "Are you sure?"}
        </p>
      )}
    </>
  );
  const look = { "data-modern": tool.modern || undefined, "data-small": tool.small || undefined, "data-big": tool.bigIcon || undefined };
  return live ? (
    <div className="rd-phone" role="group" aria-label={label} {...look}>
      {inner}
    </div>
  ) : (
    <div className="rd-phone" role="img" aria-label={label} {...look}>
      {/* A picture: everything in it is described by the label. */}
      <div aria-hidden="true">{inner}</div>
    </div>
  );
}

function Press({ live, className, label, onClick, children, done, isNew }: { live?: Live; className: string; label: string; onClick: () => void; children: string; done?: boolean; isNew?: boolean }) {
  return live ? (
    <button type="button" className={className} aria-label={label} aria-disabled={done || undefined} onClick={() => !done && onClick()} data-new={isNew}>
      {children}
    </button>
  ) : (
    <span className={className} data-new={isNew}>
      {children}
    </span>
  );
}
