import { beforeEach, expect, test } from "vitest";
import { EMPTY, parseState, reducer, sample } from "../src/state";

beforeEach(() => localStorage.clear());

test("add gives each item a new id and remove takes it away", () => {
  const added = reducer(EMPTY, { type: "add", item: { name: "Rent", kind: "expense", amountCents: 1800_00, frequency: "monthly", start: "2026-01" } });
  const twice = reducer(added, { type: "add", item: { name: "Sales", kind: "income", amountCents: 900_00, frequency: "weekly", start: "2026-01" } });
  expect(twice.items.map((item) => item.id)).toEqual(["1", "2"]);
  expect(reducer(twice, { type: "remove", id: "1" }).items.map((item) => item.name)).toEqual(["Sales"]);
  expect(EMPTY.items).toEqual([]);
});

test("the example starts in the given month and round-trips through storage", () => {
  const example = sample("2026-12");
  expect(example.items[0].start).toBe("2026-12");
  expect(example.items.at(-1)?.start).toBe("2027-03");
  expect(parseState(JSON.parse(JSON.stringify(example)))).toEqual(example);
});

test("parseState refuses anything malformed instead of half-loading it", () => {
  const good = sample("2026-01");
  expect(parseState(null)).toBeNull();
  expect(parseState({ ...good, months: 7 })).toBeNull();
  expect(parseState({ ...good, openingCents: "9000" })).toBeNull();
  expect(parseState({ ...good, items: [...good.items, { ...good.items[0], frequency: "daily" }] })).toBeNull();
  expect(parseState({ ...good, items: [{ ...good.items[0], amountCents: -5 }] })).toBeNull();
  expect(parseState({ ...good, items: [{ ...good.items[0], start: "March" }] })).toBeNull();
});
