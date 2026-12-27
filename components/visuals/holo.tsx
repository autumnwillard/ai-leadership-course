import { useId, type ReactNode } from "react";
import { HoloIcon, type HoloIconName } from "./icons";
import "./visuals.css";

/** Colour roles in figures (docs/VISUALS.md): cyan = the point, teal = good/done, azure = structure, amber = watch, red = wrong, violet = the model. */
export type Tone = "cyan" | "teal" | "azure" | "amber" | "red" | "violet";

/**
 * The frame every lesson figure sits in: a title that states the point, a holographic stage and
 * an optional caption. Put the meaning in real text, or give an <svg> role="img" and an aria-label.
 */
export function HoloFigure({ title, caption, children }: { title: string; caption?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <figure className="not-prose hz hud-ticks" aria-labelledby={id}>
      <p id={id} className="hz-title">
        {title}
      </p>
      <div className="hz-stage">{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** The projector disc from the home brain, for the base of an <svg> scene. Decorative. */
export function Projector({ cx, cy, rx, beam = 0 }: { cx: number; cy: number; rx: number; /** Height of the light cone above it. */ beam?: number }) {
  const ry = rx * 0.24;
  const id = useId();
  return (
    <g aria-hidden="true">
      {beam > 0 && (
        <>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--azure)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--azure)" stopOpacity="0.28" />
          </linearGradient>
          <path d={`M${cx - rx * 0.6} ${cy}L${cx - rx * 1.05} ${cy - beam}H${cx + rx * 1.05}L${cx + rx * 0.6} ${cy}Z`} fill={`url(#${id})`} />
        </>
      )}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="rgb(90 162 255 / 0.12)" stroke="var(--azure)" strokeWidth="1.5" filter="var(--bloom-s)" />
      <ellipse cx={cx} cy={cy} rx={rx * 0.9} ry={ry * 0.9} fill="none" stroke="var(--cyan)" strokeWidth="1" strokeDasharray="1 5" opacity="0.8" />
      <ellipse cx={cx} cy={cy} rx={rx * 0.5} ry={ry * 0.5} fill="none" stroke="var(--azure)" strokeWidth="1" opacity="0.8" />
    </g>
  );
}

export type FlowEnd = { title: string; text: string; icon: HoloIconName; tone?: Tone };
export type FlowStep = {
  /** A yes/no question. */
  ask: string;
  /** A short example or reason under it. */
  hint?: string;
  /** Where a yes leads. */
  yes: FlowEnd;
};

/** A yes/no flowchart, read top to bottom: each yes goes right to an answer, each no goes down to the next question. */
export function DecisionFlow({ title, steps, otherwise, caption }: { title: string; steps: FlowStep[]; otherwise: FlowEnd; caption?: ReactNode }) {
  return (
    <HoloFigure title={title} caption={caption}>
      <ol className="hz-flow">
        {steps.map((s) => (
          <li key={s.ask}>
            <div className="hz-ask">
              <p>{s.ask}</p>
              {s.hint && <small>{s.hint}</small>}
            </div>
            <span className="hz-yes">Yes</span>
            <End end={s.yes} />
            <span className="hz-no">No</span>
          </li>
        ))}
        <li className="is-last">
          <End end={otherwise} />
        </li>
      </ol>
    </HoloFigure>
  );
}

function End({ end }: { end: FlowEnd }) {
  return (
    <div className="hz-end" data-tone={end.tone ?? "cyan"}>
      <HoloIcon name={end.icon} />
      <p>
        <b>{end.title}</b>
        <span>{end.text}</span>
      </p>
    </div>
  );
}
