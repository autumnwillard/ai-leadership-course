import { HoloFigure } from "./holo";
import "./factory.css";

const COMPANIES = [
  { name: "StrongDM", light: 0, reads: "Nobody reads the code", text: <>The rules of one of its teams say that people don&apos;t write the code, and don&apos;t review it either. Tests and AI check it. (<a href="https://factory.strongdm.ai">its post</a>)</> },
  { name: "PostHog", light: 1, reads: "People skim most of it", text: <>Agents write about 70% of its code changes. People still skim at least 80% of those. (<a href="https://newsletter.posthog.com/p/software-factories">its newsletter</a>)</> },
  { name: "HumanLayer", light: 2, reads: "People plan it and read it", text: <>It turned the lights off in July 2025 and was rewriting its code by hand that November. Its advice since then: agree on the design first, and read the code. (<a href="https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/wsff.md">its essay</a>)</> },
];

/** L1.5: three companies on one scale, from a dark factory to a lit one. The lamp shows how much people read. */
export function Lamps() {
  return (
    <HoloFigure title="Three companies leave the lights on for different amounts of the work" caption="Each company's own account. Nobody independent has checked them, and the posts are from February, August and July 2026.">
      <ul className="hz-lamps">
        {COMPANIES.map((c) => (
          <li key={c.name}>
            <svg viewBox="0 0 160 96" aria-hidden="true" data-light={c.light}>
              <path className="is-beam" d="M64 30L18 88H142L96 30Z" />
              <path className="is-lamp" d="M80 0V12M62 30C62 18 70 12 80 12S98 18 98 30Z" />
              <path className="is-floor" d="M8 88H152M36 88V74H54V88M71 88V74H89V88M106 88V74H124V88" />
            </svg>
            <p><b>{c.name}</b> <span>{c.reads}</span></p>
            <p>{c.text}</p>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
