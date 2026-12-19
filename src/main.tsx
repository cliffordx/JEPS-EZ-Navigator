import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { parseCatalog } from "./model";
import { resolve } from "./resolve";
import raw from "../data/catalog.json";
import "./style.css";

const data = parseCatalog(raw);
const titles = {
  coverage_gap: "Route not yet verified",
  no_match: "No matching transaction",
  conflict: "Conflicting details",
  needs_input: "One more detail",
  ambiguous: "Check the transaction",
  resolved: "Verified route",
};
const examples = [
  "Notarial register book in Mandaue",
  "Certifying Copies of Document Fee in Mandaue",
  "Mediation fee in Mandaue",
  "File a civil case",
  "Motion for postponement in Cebu",
];
function App() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<[string, string][]>([]);
  const input = useRef<HTMLInputElement>(null);
  const result = resolve(query, Object.fromEntries(history), data);
  const { status, slots, question, steps } = result;
  const intent = data.intents.find((i) => i.id === slots.intent?.value);
  const place = data.places.find((p) => p.id === slots.place?.value);
  function search(value: string) {
    setText(value);
    setQuery(value.trim());
    setHistory([]);
  }
  return (
    <>
      <header>
        <strong>
          <span className="mark">↱</span> JEPS EZ Navigator
        </strong>
        <a href="https://epayment.judiciary.gov.ph/">Official JEPS ↗</a>
      </header>
      <main>
        <small>INDEPENDENT GUIDE &nbsp; / &nbsp; PHILIPPINES</small>
        <h1>Find your way through JEPS.</h1>
        <p>
          Describe the transaction and location. Leave out names, case numbers
          and payment details.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(text);
          }}
        >
          <input
            ref={input}
            aria-label="Transaction and location"
            autoComplete="off"
            spellCheck={false}
            maxLength={500}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setQuery("");
              setHistory([]);
            }}
            placeholder="What do you need to pay for?"
          />
          <button disabled={!text.trim()}>Find route →</button>
        </form>
        <div className="examples">
          {examples.map((x) => (
            <button key={x} onClick={() => search(x)}>
              {x}
            </button>
          ))}
        </div>
        <section aria-live="polite">
          {!query ? (
            <>
              <h2>What’s been checked?</h2>
              <p>
                All seven screens have been checked for Notary Book Costs and
                document certification without an archived-record search at the
                Mandaue City clerk’s office, for an individual without a fee
                exemption. Other transactions are still being checked.
              </p>
            </>
          ) : (
            <>
              <small>
                {[intent?.label, place?.label].filter(Boolean).join(" · ")}
              </small>
              <h2>{titles[status]}</h2>
              {result.level && (
                <b>
                  {result.level} ·{" "}
                  {
                    {
                      L1: "Catalogue entry",
                      L2: "Observed through the Case Type list",
                      L3: "Requirements identified",
                      L4: "Verified through Summary",
                    }[result.level]
                  }
                </b>
              )}
              {result.preview.length > 0 && (
                <>
                  <p>
                    Observed options only. This does not establish which fee
                    applies.
                  </p>
                  <ul>
                    {result.preview.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {result.requirements.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </>
              )}
              {status === "coverage_gap" && (
                <p>
                  {data.coverage.find((c) => c.intent === intent?.id)?.reason}{" "}
                  Check with the relevant court before choosing a service.
                </p>
              )}
              {status === "no_match" && (
                <p>Try the name of a service or one of the examples above.</p>
              )}
              {status === "conflict" && (
                <p>Use one location and check your selections.</p>
              )}
              {question && (
                <fieldset>
                  <legend>{question.label}</legend>
                  {question.options.map((o) => (
                    <button
                      key={o.id}
                      onClick={() =>
                        setHistory([...history, [question.key, o.id]])
                      }
                    >
                      {o.label}
                    </button>
                  ))}
                </fieldset>
              )}
              {steps.length > 0 && (
                <>
                  <p>
                    Open the{" "}
                    <a
                      href="https://epayment.judiciary.gov.ph/AssessmentCalculator"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Assessment Calculator ↗
                    </a>{" "}
                    and follow these screens. Enter private details only on
                    JEPS.
                  </p>
                  <ol aria-label="Navigation flowchart">
                    {steps.map((step, i) => {
                      const [title, ...lines] = step.split("\n");
                      return (
                        <li key={i}>
                          <strong>{title}</strong>
                          {lines.map((line) => (
                            <div key={line}>{line}</div>
                          ))}
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
              {data.evidence
                .filter((e) => result.evidence.includes(e.id))
                .map((e) => (
                  <p className="source" key={e.id}>
                    <a href={e.url}>{e.scope} ↗</a> ·{" "}
                    {e.observedAt.slice(0, 10)}
                  </p>
                ))}
              <div className="actions">
                {history.length > 0 && (
                  <button onClick={() => setHistory(history.slice(0, -1))}>
                    ← Back
                  </button>
                )}
                <button
                  onClick={() => {
                    input.current?.focus();
                    input.current?.select();
                  }}
                >
                  Edit search
                </button>
                <button
                  onClick={() => {
                    search("");
                    input.current?.focus();
                  }}
                >
                  Reset
                </button>
              </div>
            </>
          )}
        </section>
        <details>
          <summary>How fee requirements vary</summary>
          <p>JEPS supplies required fields for the selected transaction and exemption condition. Complete only the fields it displays. For the verified certification route without exemption, Number of Pages is required. Other transactions may request different information.</p>
        </details>
        <details>
          <summary>Observed dropdowns · Request Details (1/7)</summary>
          <p>
            Initial options only. These lists do not establish which service
            applies.
          </p>
          {data.contexts
            .filter((c) => !Object.keys(c.parents).length)
            .map((c) => (
              <div key={c.id}>
                <b>{c.label}</b>
                <ul>
                  {c.options.map((o) => (
                    <li key={o.id}>{o.label}</li>
                  ))}
                </ul>
              </div>
            ))}
          <a href="https://epayment.judiciary.gov.ph/AssessmentCalculator">
            Assessment Calculator ↗
          </a>{" "}
          · Checked 18 December 2026
        </details>
      </main>
      <footer>
        Independent project, unaffiliated with the Judiciary. No legal advice or
        fee calculation. JEPS may change. Searches stay in this tab. · v
        {data.version}
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
