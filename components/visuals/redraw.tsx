import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import "./redraw.css";

const Readers = ({ n }: { n: 1 | 2 }) => (
  <span className="hz-redraw-who" data-tone="azure">
    <span>{Array.from({ length: n }, (_, i) => <HoloIcon key={i} name="person" />)}</span>
    <b>{n === 1 ? "One doctor" : "Two doctors"}</b>
  </span>
);

/** L1.1: breast screening in the MASAI trial. The AI didn't help with a reading, it decided how many readings there were. */
export function FewerReadings() {
  return (
    <HoloFigure
      title="The AI decided how many people had to look"
      caption="Each group had about 53,000 women. A reading is one doctor looking at one woman's X-rays."
    >
      <div className="hz-redraw">
        <section>
          <h4>Before</h4>
          <div className="hz-redraw-lane"><span>Every X-ray</span><Readers n={2} /></div>
          <p className="hz-redraw-n"><b>109,692</b> readings</p>
        </section>
        <section>
          <h4>After</h4>
          <div className="hz-redraw-ai" data-tone="violet"><HoloIcon name="brain" /> <b>The AI scores every X-ray</b></div>
          <div className="hz-redraw-lane"><span>Lower risk, which is most of them</span><Readers n={1} /></div>
          <div className="hz-redraw-lane"><span>The highest risk</span><Readers n={2} /></div>
          <p className="hz-redraw-n" data-tone="teal"><b>61,248</b> readings</p>
        </section>
      </div>
    </HoloFigure>
  );
}
