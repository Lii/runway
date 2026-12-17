import { useState, type FormEvent } from "react";
import { FREQUENCIES, isMonth, type Frequency, type Item, type Kind } from "../lib/forecast";
import { parseAmount } from "../lib/money";

const LABELS: Record<Frequency, string> = {
  once: "Once",
  weekly: "Every week",
  monthly: "Every month",
  quarterly: "Every quarter",
  yearly: "Every year",
};

export function ItemForm({ start, onAdd }: { start: string; onAdd: (item: Omit<Item, "id">) => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [month, setMonth] = useState(start);
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const amountCents = parseAmount(amount);
    if (name.trim() === "") return setError("Give it a name.");
    if (amountCents === null || amountCents === 0) return setError("Enter an amount like 1200 or 85.50.");
    if (!isMonth(month)) return setError("Pick the month it starts.");
    onAdd({ name: name.trim(), kind, amountCents, frequency, start: month });
    setName("");
    setAmount("");
    setError("");
  }

  return (
    <form className="panel form" onSubmit={submit} aria-label="Add income or expense">
      <h2>Add a line</h2>
      <div className="toggle" role="radiogroup" aria-label="Type">
        {(["income", "expense"] as const).map((option) => (
          <button key={option} type="button" role="radio" aria-checked={kind === option}
            className={kind === option ? "on" : ""} onClick={() => setKind(option)}>
            {option === "income" ? "Money in" : "Money out"}
          </button>
        ))}
      </div>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Rent" /></label>
      <div className="row">
        <label>Amount ($)<input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="1800" /></label>
        <label>How often
          <select value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
            {FREQUENCIES.map((option) => <option key={option} value={option}>{LABELS[option]}</option>)}
          </select>
        </label>
      </div>
      <label>Starting<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
      <p className="error" role="alert">{error}</p>
      <button className="primary">Add</button>
    </form>
  );
}
