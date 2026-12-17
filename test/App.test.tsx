import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test } from "vitest";
import { App } from "../src/App";

const NOW = new Date(2026, 11, 17);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

test("starts empty and loads the example", async () => {
  render(<App now={NOW} />);
  expect(screen.getByText("Start with what you know")).toBeTruthy();
  await userEvent.click(screen.getAllByRole("button", { name: "Load example" })[0]);
  expect(screen.getByRole("heading", { name: /^Cash (runs out|lasts)/ })).toBeTruthy();
  expect(screen.getByRole("img", { name: /Cash balance over 12 months/ })).toBeTruthy();
  expect(screen.getByText("Payroll")).toBeTruthy();
});

test("adding lines updates the verdict", async () => {
  const user = userEvent.setup();
  render(<App now={NOW} />);
  await user.type(screen.getByLabelText(/Cash in the bank today/), "1000");
  const form = screen.getByRole("form", { name: "Add income or expense" });
  await user.type(within(form).getByLabelText("Name"), "Rent");
  await user.type(within(form).getByLabelText(/Amount/), "400");
  await user.click(within(form).getByRole("button", { name: "Add" }));
  expect(screen.getByRole("heading", { name: "Cash runs out in Feb 2027" })).toBeTruthy();
  expect(screen.getByText("2 months of runway at this rate.")).toBeTruthy();

  await user.click(within(form).getByRole("radio", { name: "Money in" }));
  await user.type(within(form).getByLabelText("Name"), "Retainer");
  await user.type(within(form).getByLabelText(/Amount/), "500");
  await user.click(within(form).getByRole("button", { name: "Add" }));
  expect(screen.getByRole("heading", { name: "Cash lasts the full 12 months" })).toBeTruthy();
});

test("rejects a bad amount with a message", async () => {
  const user = userEvent.setup();
  render(<App now={NOW} />);
  const form = screen.getByRole("form", { name: "Add income or expense" });
  await user.type(within(form).getByLabelText("Name"), "Rent");
  await user.type(within(form).getByLabelText(/Amount/), "lots");
  await user.click(within(form).getByRole("button", { name: "Add" }));
  expect(within(form).getByRole("alert").textContent).toBe("Enter an amount like 1200 or 85.50.");
});

test("remembers the plan across reloads and can remove a line", async () => {
  const user = userEvent.setup();
  const first = render(<App now={NOW} />);
  await user.click(screen.getAllByRole("button", { name: "Load example" })[0]);
  first.unmount();
  render(<App now={NOW} />);
  expect(screen.getByText("Payroll")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Remove Payroll" }));
  expect(screen.queryByText("Payroll")).toBeNull();
});
