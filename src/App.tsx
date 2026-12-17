import { useMemo, useState } from "react";
import { Chart } from "./components/Chart";
import { ItemForm } from "./components/ItemForm";
import { ItemList } from "./components/ItemList";
import { currentMonth, forecast, summarize } from "./lib/forecast";
import { formatMoney, formatMonth, parseAmount } from "./lib/money";
import { EMPTY, HORIZONS, sample, usePersistentReducer } from "./state";

export function App({ now = new Date() }: { now?: Date }) {
  const start = currentMonth(now);
  const [state, dispatch] = usePersistentReducer("runway:v1");
  const [opening, setOpening] = useState(state.openingCents === 0 ? "" : String(state.openingCents / 100));
  const rows = useMemo(() => forecast(state.items, state.openingCents, start, state.months), [state, start]);
  const summary = useMemo(() => summarize(rows, state.openingCents), [rows, state.openingCents]);
  const empty = state.items.length === 0;

  function changeOpening(text: string) {
    setOpening(text);
    const cents = text.trim() === "" ? 0 : parseAmount(text);
    if (cents !== null) dispatch({ type: "setOpening", cents });
  }

  function loadExample() {
    const example = sample(start);
    dispatch({ type: "replace", state: example });
    setOpening(String(example.openingCents / 100));
  }

  function clear() {
    dispatch({ type: "replace", state: EMPTY });
    setOpening("");
  }

  const verdict = summary.runsOut === null
    ? { tone: "good", headline: `Cash lasts the full ${state.months} months`, detail: `Ending at ${formatMoney(summary.endBalance)}.` }
    : {
        tone: "bad",
        headline: `Cash runs out in ${formatMonth(summary.runsOut)}`,
        detail: summary.monthsOfRunway === 0
          ? "The first month already ends below zero."
          : `${summary.monthsOfRunway} month${summary.monthsOfRunway === 1 ? "" : "s"} of runway at this rate.`,
      };

  return (
    <main>
      <header className="top">
        <div>
          <h1>runway</h1>
          <p className="lead">How long does the money last? Add what comes in and what goes out.</p>
        </div>
        <div className="actions">
          <button type="button" className="quiet" onClick={loadExample}>Load example</button>
          {!empty && <button type="button" className="quiet" onClick={clear}>Clear</button>}
        </div>
      </header>

      <section className="controls">
        <label>Cash in the bank today ($)
          <input value={opening} onChange={(e) => changeOpening(e.target.value)} inputMode="decimal" placeholder="9000" />
        </label>
        <div className="toggle" role="radiogroup" aria-label="Forecast length">
          {HORIZONS.map((months) => (
            <button key={months} type="button" role="radio" aria-checked={state.months === months}
              className={state.months === months ? "on" : ""} onClick={() => dispatch({ type: "setMonths", months })}>
              {months} months
            </button>
          ))}
        </div>
      </section>

      {empty ? (
        <section className="panel empty">
          <h2>Start with what you know</h2>
          <p>Add rent, payroll and your main income below, or load an example business to see how it works.</p>
          <button type="button" className="primary" onClick={loadExample}>Load example</button>
        </section>
      ) : (
        <>
          <section className={`verdict ${verdict.tone}`} aria-live="polite">
            <h2>{verdict.headline}</h2>
            <p>{verdict.detail}</p>
          </section>
          <section className="cards" aria-label="Summary">
            <div className="card"><span>Lowest point</span><strong>{formatMoney(summary.lowestBalance)}</strong><small>{summary.lowestMonth ? formatMonth(summary.lowestMonth) : "Today"}</small></div>
            <div className="card"><span>Average month</span><strong>{formatMoney(summary.averageNet)}</strong><small>{summary.averageNet < 0 ? "burning cash" : "adding cash"}</small></div>
            <div className="card"><span>After {state.months} months</span><strong>{formatMoney(summary.endBalance)}</strong><small>{formatMonth(rows.at(-1)?.month ?? start)}</small></div>
          </section>
          <section className="panel">
            <Chart rows={rows} opening={state.openingCents} />
            <p className="legend"><i className="k line" />Balance at month end <i className="k in" />Net cash in <i className="k out" />Net cash out</p>
          </section>
        </>
      )}

      <div className="grid">
        <ItemForm start={start} onAdd={(item) => dispatch({ type: "add", item })} />
        <ItemList items={state.items} onRemove={(id) => dispatch({ type: "remove", id })} />
      </div>

      {!empty && (
        <details className="panel">
          <summary>Month by month</summary>
          <table>
            <thead><tr><th>Month</th><th className="num">In</th><th className="num">Out</th><th className="num">Net</th><th className="num">Balance</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.month}>
                  <td>{formatMonth(row.month)}</td>
                  <td className="num">{formatMoney(row.income)}</td>
                  <td className="num">{formatMoney(row.expenses)}</td>
                  <td className={row.net < 0 ? "num bad" : "num"}>{formatMoney(row.net)}</td>
                  <td className={row.balance < 0 ? "num bad" : "num"}>{formatMoney(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <footer>Everything stays in your browser. Nothing is sent anywhere.</footer>
    </main>
  );
}
