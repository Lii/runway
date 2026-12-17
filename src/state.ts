import { useEffect, useReducer, type Dispatch } from "react";
import { addMonths, FREQUENCIES, isMonth, type Frequency, type Item, type Kind } from "./lib/forecast";

export interface State {
  openingCents: number;
  // How far ahead to project.
  months: number;
  // The id the next item will get. Kept in state so the reducer stays pure.
  nextId: number;
  items: Item[];
}

export type Action =
  | { type: "add"; item: Omit<Item, "id"> }
  | { type: "remove"; id: string }
  | { type: "setOpening"; cents: number }
  | { type: "setMonths"; months: number }
  | { type: "replace"; state: State };

export const HORIZONS = [6, 12, 24] as const;
export const EMPTY: State = { openingCents: 0, months: 12, nextId: 1, items: [] };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return {
        ...state,
        nextId: state.nextId + 1,
        items: [...state.items, { ...action.item, id: String(state.nextId) }],
      };
    case "remove":
      return { ...state, items: state.items.filter((item) => item.id !== action.id) };
    case "setOpening":
      return { ...state, openingCents: action.cents };
    case "setMonths":
      return { ...state, months: action.months };
    case "replace":
      return action.state;
  }
}

// A small design studio, to show what the tool does before any typing.
export function sample(start: string): State {
  const rows: [string, Kind, number, Frequency, number][] = [
    ["Client retainers", "income", 6200_00, "monthly", 0],
    ["Project work", "income", 9000_00, "quarterly", 1],
    ["Payroll", "expense", 5200_00, "monthly", 0],
    ["Rent", "expense", 1800_00, "monthly", 0],
    ["Software", "expense", 85_00, "weekly", 0],
    ["Quarterly tax", "expense", 3600_00, "quarterly", 2],
    ["Insurance", "expense", 2400_00, "yearly", 2],
    ["New laptop", "expense", 2100_00, "once", 3],
  ];
  return {
    openingCents: 9000_00,
    months: 12,
    nextId: rows.length + 1,
    items: rows.map(([name, kind, amountCents, frequency, offset], index) => ({
      id: String(index + 1),
      name,
      kind,
      amountCents,
      frequency,
      start: addMonths(start, offset),
    })),
  };
}

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

function parseItem(raw: unknown): Item | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { id, name, kind, amountCents, frequency, start, end } = raw as Record<string, unknown>;
  if (typeof id !== "string" || typeof name !== "string" || name === "") return null;
  if (kind !== "income" && kind !== "expense") return null;
  if (!FREQUENCIES.some((candidate) => candidate === frequency)) return null;
  if (!isCount(amountCents) || typeof start !== "string" || !isMonth(start)) return null;
  if (end !== undefined && (typeof end !== "string" || !isMonth(end))) return null;
  const item: Item = { id, name, kind, amountCents, frequency: frequency as Frequency, start };
  return end === undefined ? item : { ...item, end };
}

// Saved data is untrusted input: it may come from an older version, be edited by
// hand or simply be corrupt. Anything that does not check out is discarded whole.
export function parseState(raw: unknown): State | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { openingCents, months, nextId, items } = raw as Record<string, unknown>;
  if (typeof openingCents !== "number" || !Number.isInteger(openingCents)) return null;
  if (!HORIZONS.some((horizon) => horizon === months) || !isCount(nextId) || !Array.isArray(items)) return null;
  const parsed = items.map(parseItem);
  if (parsed.some((item) => item === null)) return null;
  return { openingCents, months: months as number, nextId, items: parsed as Item[] };
}

function load(key: string): State {
  try {
    const saved = localStorage.getItem(key);
    return (saved !== null && parseState(JSON.parse(saved))) || EMPTY;
  } catch {
    // Storage is blocked or the JSON is broken: start fresh.
    return EMPTY;
  }
}

// useReducer, with the state restored from and saved to the browser's storage.
export function usePersistentReducer(key: string): [State, Dispatch<Action>] {
  const [state, dispatch] = useReducer(reducer, key, load);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Private browsing or a full disk. The app still works; it just will not remember.
    }
  }, [key, state]);
  return [state, dispatch];
}
