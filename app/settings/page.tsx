import type { Metadata } from "next";
import { Panel } from "@/components/ui/panel";
import { DisplayPrefs } from "@/components/shell/display-prefs";
import "./settings.css";

export const metadata: Metadata = { title: "Settings" };

/** Settings (DESIGN.md §5.6): Display (the top bar's Daylight, Sound, Motion), keys, progress. */
export default function SettingsPage() {
  return (
    <div className="set">
      <header className="set-head">
        <p className="set-kicker">Ship systems</p>
        <h1 className="set-title">Settings</h1>
        <p className="set-lede">How Starboard looks, sounds and moves on this device. The same switches sit in the top bar.</p>
      </header>

      <Panel label="Display" meta="Saved in this browser">
        <DisplayPrefs />
      </Panel>

      <Panel label="Keys">
        <dl className="set-keys">
          <dt>
            <kbd>Esc</kbd>
          </dt>
          <dd>
            Back one level, the same as the top bar&rsquo;s Back
            <span className="set-hint">Not while you&rsquo;re typing or a menu is open</span>
          </dd>
          <dt>
            <kbd>Space</kbd>
          </dt>
          <dd>Show the answer in a review session</dd>
          <dt>
            <kbd>1</kbd>–<kbd>4</kbd>
          </dt>
          <dd>Grade a review card: Again, Hard, Good, Easy</dd>
        </dl>
      </Panel>

      <Panel label="Progress" meta={<span className="chip chip-signal">Coming soon</span>}>
        <p className="set-note">Export and import of your progress arrive in build phase 9.</p>
        <p className="set-note">Until then, your progress stays in the course database on this machine.</p>
      </Panel>
    </div>
  );
}
