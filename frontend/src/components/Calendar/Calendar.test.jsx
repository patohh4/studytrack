import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MONTH_NAMES } from "../../lib/calendar.js";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import Calendar from "./Calendar.jsx";

const now = new Date();
const task = {
  id: "t1",
  title: "Здати лабораторну",
  due_at: new Date(now.getFullYear(), now.getMonth(), 15, 12).toISOString(),
  completed_at: null,
};

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  localStorage.setItem("studytrack.session", JSON.stringify(TEST_SESSION));
  vi.stubGlobal("fetch", mockFetch({ "/rest/v1/tasks": { body: [task] } }));
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("shows current month, weekdays and deadline link", async () => {
  renderComponent(<Calendar />);
  expect(
    screen.getByRole("heading", { name: `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}` }),
  ).toBeTruthy();
  expect(screen.getByText("Пн")).toBeTruthy();
  expect(screen.getByText("Нд")).toBeTruthy();
  const link = await screen.findByRole("link", { name: "Здати лабораторну" });
  expect(link.getAttribute("href")).toBe("/tasks/t1");
});

test("switches months with navigation buttons", async () => {
  const user = userEvent.setup();
  renderComponent(<Calendar />);
  await screen.findByRole("link", { name: "Здати лабораторну" });

  await user.click(screen.getByRole("button", { name: "Наступний місяць" }));
  expect(screen.queryByRole("link", { name: "Здати лабораторну" })).toBeNull();

  await user.click(screen.getByRole("button", { name: "Попередній місяць" }));
  await user.click(screen.getByRole("button", { name: "Попередній місяць" }));
  expect(screen.queryByRole("link", { name: "Здати лабораторну" })).toBeNull();
});
