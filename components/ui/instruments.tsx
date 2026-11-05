import type { CSSProperties } from "react";
import { LEVELS, type Level } from "@/lib/mastery";
import { describeWeek, wave, type RhythmDay } from "@/lib/rhythm";

/**
 * HUD instruments (DESIGN.md §4.5): server-rendered SVG, no client JS. Every instrument shows
 * its value as text as well as shape; colour is never the only signal.
 */

const f2 = (n: number) => n.toFixed(2);
function arcPath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => `${f2(cx + r * Math.cos((a * Math.PI) / 180))} ${f2(cy + r * Math.sin((a * Math.PI) / 180))}`;
  return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}

/** One objective's mastery: four arc segments (one per level step) plus "n/4", name and level word. */
export function RingGauge({ level, name, title }: { level: Level; name: string; title?: string }) {
  const segs = [0, 1, 2, 3].map((i) => {
    const a0 = 135 + i * 67.5 + 3;
    return <path key={i} className={`seg${i < level ? " on" : ""}`} d={arcPath(50, 50, 38, a0, a0 + 61.5)} />;
  });
  let ticks = "";
  for (let a = 135; a <= 405; a += 13.5) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), r2 = a % 67.5 === 0 ? 50 : 48;
    ticks += `M${(50 + c * 46).toFixed(1)} ${(50 + s * 46).toFixed(1)}L${(50 + c * r2).toFixed(1)} ${(50 + s * r2).toFixed(1)}`;
  }
  return (
    <div className={`gauge${level === 4 ? " m4" : ""}`} title={title}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ring" cx="50" cy="50" r="28" />
        <path className="tk" d={ticks} />
        {segs}
        <text className="cv" x="50" y="55" textAnchor="middle">
          {level}/4
        </text>
      </svg>
      <span className="gauge-name">{name}</span>
      <span className="gauge-level">{LEVELS[level]}</span>
    </div>
  );
}

/**
 * Summary ring: one arc segment per objective, each filled to level/4, with a big centre value.
 * `label` is the accessible summary (the ring is role="img").
 */
export function SummaryRing({ levels, value, unit, label }: { levels: Level[]; value: string; unit: string; label: string }) {
  const C = 68, R = 54, n = Math.max(levels.length, 1), gap = n > 1 ? 6 : 0, seg = 360 / n - gap;
  const arc = (a0: number, a1: number) => arcPath(C, C, R, a0, a1);
  return (
    <svg viewBox="0 0 136 136" role="img" aria-label={label}>
      {levels.map((lv, i) => {
        const a0 = -90 + i * (360 / n) + gap / 2;
        return (
          <g key={i}>
            <path className="sg" d={arc(a0, a0 + seg)} />
            {lv > 0 && <path className={`sf${lv === 4 ? " m4" : ""}`} d={arc(a0, a0 + (seg * lv) / 4)} />}
          </g>
        );
      })}
      <text className="big" x="68" y="72" textAnchor="middle">
        {value}
      </text>
      <text className="sm" x="68" y="90" textAnchor="middle">
        {unit}
      </text>
    </svg>
  );
}

/**
 * The weekly-rhythm waveform. The rider dot moves along the trace itself (CSS offset-path with
 * the trace's own path data), so it climbs and drops with every spike. It stops at today and
 * restarts; with reduced motion or Motion off it sits still at today.
 */
export function Waveform({ days, id = "wave" }: { days: RhythmDay[]; id?: string }) {
  const w = wave(days);
  const todayIdx = days.findIndex((d) => d.today);
  // The rider's path is the trace up to today's resting point, so it ends (and rests) on today.
  const style = { "--wave-path": `path("${w.rider}")`, "--today-at": "100%" } as CSSProperties;
  const last = w.points[w.points.length - 1];
  return (
    <svg className="wave" viewBox={`0 0 ${w.width} ${w.height}`} role="img" aria-labelledby={`${id}-t`}>
      <title id={`${id}-t`}>{describeWeek(days)}</title>
      <g aria-hidden="true">
        <line className="base" x1="4" y1={w.baseline} x2={w.width - 4} y2={w.baseline} />
        {todayIdx >= 0 && <line className="today" x1={w.xs[todayIdx]} y1="12" x2={w.xs[todayIdx]} y2={w.baseline + 12} />}
        <path className="area" d={`${w.d}L${last[0]} ${w.height - 20}L4 ${w.height - 20}Z`} />
        <path className="tr" d={w.d} />
        {w.future && <path className="fut" d={w.future} />}
        {days.map((d, i) => (
          <g key={d.date}>
            <text className={`dl${d.today ? " td" : ""}`} x={w.xs[i]} y={w.height - 4} textAnchor="middle">
              {d.label}
            </text>
            {w.peaks[i] && (
              <text className="mv" x={w.peaks[i]![0]} y={w.peaks[i]![1] - 6} textAnchor="middle">
                {d.items}
              </text>
            )}
          </g>
        ))}
        <circle className="rider amb" r="2.6" style={style} data-today-at={w.todayAt.toFixed(4)} />
      </g>
    </svg>
  );
}

/** Mastery level as four skewed cells plus the word. */
export function LevelBar({ level }: { level: Level }) {
  return (
    <span className={`lvl${level === 4 ? " m4" : ""}`} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={i < level ? "on" : undefined} />
      ))}
    </span>
  );
}
