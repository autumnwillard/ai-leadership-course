"use client";

import { useId } from "react";
import { useHudPrefs } from "@/components/shell/hud-toggles";

/**
 * The choice at the top of a lab that has two versions. It's remembered in this browser, and CSS
 * shows the chosen version (app/globals.css), so the page is right before it hydrates. With
 * "I can't run a terminal" on there's nothing to choose, so a note takes its place.
 */
export function LabWhere() {
  const name = useId();
  const { inChat, chooseChat } = useHudPrefs();
  return (
    <>
      <fieldset className="lab-where labs-only">
        <legend>Where will you do this lab?</legend>
        <div className="seg seg-lab">
          <label>
            <input type="radio" name={name} value="terminal" checked={!inChat} onChange={() => chooseChat(false)} />
            <span>In a terminal or an app</span>
          </label>
          <label>
            <input type="radio" name={name} value="chat" checked={inChat} onChange={() => chooseChat(true)} />
            <span>In a chatbot</span>
          </label>
        </div>
      </fieldset>
      <p className="lab-where-note nolabs-only">
        This is the chatbot version, because you said you can&apos;t run a terminal. If you can&apos;t use a chatbot either, skip
        the lab. The exercises in the lesson practice the main part of it.
      </p>
    </>
  );
}
