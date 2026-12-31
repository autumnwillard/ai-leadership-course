"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { dollars } from "./chain-model";
import { Toy } from "./toy";
import { askAI, programPrice, RIGHT, RULES, TIMES } from "./twenty-model";
import "./twenty.css";

const price = (n: number) => dollars(Math.round(n * 100) / 100);

function Prices({ name, prices }: { name: string; prices: number[] }) {
  const right = prices.filter((p) => p === RIGHT).length;
  return (
    <>
      <ul className="twenty-grid" aria-label={`${name}, ${TIMES} answers`}>
        {prices.map((p, i) => <li key={i} data-bad={p !== RIGHT || undefined}>{price(p)}{p !== RIGHT && <span className="sr-only">, wrong</span>}</li>)}
      </ul>
      <p className="twenty-n" data-ok={right === TIMES}><b>{right} of {TIMES}</b> right</p>
    </>
  );
}

export function TwentyToy() {
  const [round, setRound] = useState(0);
  const [careful, setCareful] = useState(false);
  const [asked, setAsked] = useState<{ round: number; careful: boolean; fixed: boolean }>();
  const [fixed, setFixed] = useState(false);
  const [say, setSay] = useState("");

  const go = () => {
    setAsked({ round, careful, fixed });
    setRound(round + 1);
    if (fixed) setSay(careful ? "The program is right all 20 times, and it will be tomorrow too. AI still slipped once, and you can’t tell where it will be next." : "The program is right all 20 times, and it will be tomorrow too. AI slipped twice, and in other places than before.");
    else if (!asked) setSay("AI got 18 right. The program got all 20 wrong, and wrong in the same way, so there’s a rule to find. Compare its rules with the price list.");
    else setSay("AI’s mistakes have moved. The program is still wrong all 20 times, because one of its rules doesn’t match the price list.");
  };
  const check = (i: number) => {
    if (RULES[i].fixed) {
      setFixed(true);
      setSay("Found it. This order comes to exactly $180, and the program only gave the discount above that. The AI has changed the rule. Price the order again.");
    } else setSay(RULES[i].reply!);
  };

  return (
    <Toy
      title="Price one order twenty times"
      goal={<>A café wants 5 kg of Old Blue at $24 and 10 goat logs at $6. <b>The right price is {price(RIGHT)}.</b> Have both price it 20 times, then get one of them to be right every time.</>}
      note="Both are made up. How often a real AI slips on a sum depends on the model, and some use a calculator by themselves."
    >
      <p className="twenty-list"><b>Your price list says:</b> 10% off when the cheese comes to $180 or more. The van is $8, with no discount.</p>
      <div className="twenty-cols">
        <section aria-label="Ask AI every time" data-by="ai">
          <h4>Ask AI every time</h4>
          <p>It gets the order and the price list, and works out the price. You ask 20 times.</p>
          <label className="toy-tick"><input type="checkbox" checked={careful} onChange={() => setCareful(!careful)} /><span>Add “Be careful, and check your sums”</span></label>
          {asked && <Prices name="AI" prices={askAI(asked.round, asked.careful)} />}
        </section>
        <section aria-label="A program that AI wrote once" data-by="program">
          <h4>A program that AI wrote once</h4>
          <p>You asked AI for a small program, and for its rules in plain words:</p>
          <ol className="twenty-rules">
            {RULES.map((r, i) => (
              <li key={r.text} data-fixed={(fixed && !!r.fixed) || undefined}>
                <span>{fixed && r.fixed ? r.fixed : r.text}</span>
                {asked && !fixed && <button type="button" onClick={() => check(i)}>Have AI check this rule<span className="sr-only">: {r.text}</span></button>}
              </li>
            ))}
          </ol>
          {asked && <Prices name="The program" prices={Array<number>(TIMES).fill(programPrice(asked.fixed))} />}
        </section>
      </div>
      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={go}>{asked ? "Price it 20 times again" : "Price it 20 times"}</button>
      </div>
      <p role="status" className="toy-say">{say}</p>
    </Toy>
  );
}
