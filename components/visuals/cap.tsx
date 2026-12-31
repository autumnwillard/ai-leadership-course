import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import "./cap.css";

/** CAP.3: the AI isn't told the client's clinic, and that one gap causes most of the extra bill and Brightpath's complaints. */
export function OneCause() {
  return (
    <HoloFigure title="One missing fact causes most of the extra bill and nearly all the complaints" caption="A month's texts about moving an appointment, at the 40 customers with several locations.">
      <div className="hz-cap">
        <ol>
          <li className="hz-card" data-tone="violet"><HoloIcon name="agent" /><p><b>The AI doesn&apos;t know which clinic</b> the client goes to, so it often offers another clinic&apos;s times.</p></li>
          <li className="hz-card" data-tone="amber"><HoloIcon name="loop" /><p><b>The check rejects the draft</b> and doesn&apos;t say why. The AI tries again, up to ten times, and 4,800 drafts a month never pass.</p></li>
        </ol>
        <ul>
          <li className="hz-card" data-tone="amber"><HoloIcon name="money" /><p><b>The bill: $7,200</b> for the extra tries, about $1.50 for each of those drafts.</p></li>
          <li className="hz-card" data-tone="red"><HoloIcon name="speech" /><p><b>The complaints: 11 of 14.</b> The front desk gets the last draft anyway, with no warning.</p></li>
        </ul>
      </div>
    </HoloFigure>
  );
}
