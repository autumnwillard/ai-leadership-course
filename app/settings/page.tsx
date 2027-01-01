import type { Metadata } from "next";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { TrackQuestion } from "@/components/course/track-question";
import { WeeklyJob } from "@/components/course/weekly-job";
import { DisplayPrefs, LabsPref } from "@/components/shell/display-prefs";

export const metadata: Metadata = { title: "Settings" };

/** Settings (DESIGN.md §5.6): Display (the top bar's Sound and Motion), keys, progress. */
export default function SettingsPage() {
  return (
    <div className="set">
      <header className="set-head">
        <p className="set-kicker">Ship systems</p>
        <h1 className="set-title">Settings</h1>
        <p className="set-lede">How Starboard sounds and moves on this device, whether it shows labs, which track you take, and the job you do every week. Sound and Motion are in the top bar too.</p>
      </header>

      <Panel label="Display" meta="Saved in this browser">
        <DisplayPrefs />
      </Panel>

      <Panel label="Your track" meta="Saved with your progress">
        <TrackQuestion inSettings />
      </Panel>

      <div id="weekly-job" className="set-job">
        <Panel label="Your weekly job" meta="Saved with your progress">
          <WeeklyJob />
        </Panel>
      </div>

      <Panel label="Labs" meta="Saved in this browser">
        <LabsPref />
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

      <Panel label="Progress">
        <p className="set-note">
          Your progress, your weekly job and what you write are saved on this computer, in the course&rsquo;s own folder. You can&rsquo;t
          move them to another computer yet, but you can copy or delete everything you&rsquo;ve written in{" "}
          <Link href="/answers">Your answers</Link>, including your answers about your job.
        </p>
      </Panel>
    </div>
  );
}
