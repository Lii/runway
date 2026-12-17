import { monthlyEquivalent, type Item } from "../lib/forecast";
import { formatMoney, formatMonth } from "../lib/money";

const EVERY: Record<Item["frequency"], string> = {
  once: "once",
  weekly: "/ week",
  monthly: "/ month",
  quarterly: "/ quarter",
  yearly: "/ year",
};

function Group({ title, items, onRemove }: { title: string; items: Item[]; onRemove: (id: string) => void }) {
  const total = items.reduce((sum, item) => sum + monthlyEquivalent(item), 0);
  return (
    <section className="group">
      <header><h3>{title}</h3><span>{formatMoney(total)} / month on average</span></header>
      {items.length === 0 ? <p className="muted">Nothing yet.</p> : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>{formatMoney(item.amountCents)} {EVERY[item.frequency]} · from {formatMonth(item.start)}</small>
              </div>
              <button type="button" className="quiet" onClick={() => onRemove(item.id)} aria-label={`Remove ${item.name}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ItemList({ items, onRemove }: { items: Item[]; onRemove: (id: string) => void }) {
  return (
    <div className="panel lists">
      <Group title="Money in" items={items.filter((item) => item.kind === "income")} onRemove={onRemove} />
      <Group title="Money out" items={items.filter((item) => item.kind === "expense")} onRemove={onRemove} />
    </div>
  );
}
