import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import Dashboard from "./Dashboard.jsx";

const tasks = [
  { id: "t1", title: "Активне завдання", due_at: "2030-01-10T10:00:00Z", completed_at: null },
  { id: "t2", title: "Виконане завдання", due_at: null, completed_at: "2026-01-01T10:00:00Z" },
  { id: "t3", title: "Прострочене завдання", due_at: "2020-01-10T10:00:00Z", completed_at: null },
];

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  localStorage.setItem("studytrack.session", JSON.stringify(TEST_SESSION));
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const stat = (label) => screen.getByText(label).parentElement;

test("shows loading and then tasks with statistics", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { body: tasks }, "/rest/v1/courses": { body: [] } }),
  );
  renderComponent(<Dashboard />);
  expect(screen.getByText("Завантаження…")).toBeTruthy();

  expect(await screen.findByText("Активне завдання")).toBeTruthy();
  expect(within(stat("Усього завдань")).getByText("3")).toBeTruthy();
  expect(within(stat("Виконано")).getByText("1")).toBeTruthy();
  expect(within(stat("Прострочено")).getByText("1")).toBeTruthy();
});

test("filters tasks by tab", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { body: tasks }, "/rest/v1/courses": { body: [] } }),
  );
  const user = userEvent.setup();
  renderComponent(<Dashboard />);
  await screen.findByText("Активне завдання");

  await user.click(screen.getByRole("tab", { name: "Виконані" }));
  expect(screen.queryByText("Активне завдання")).toBeNull();
  expect(screen.getByText("Виконане завдання")).toBeTruthy();

  await user.click(screen.getByRole("tab", { name: "Активні" }));
  expect(screen.queryByText("Виконане завдання")).toBeNull();
  expect(screen.getByText("Прострочене завдання")).toBeTruthy();
});

test("shows empty text when there are no tasks", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { body: [] }, "/rest/v1/courses": { body: [] } }),
  );
  renderComponent(<Dashboard />);
  expect(await screen.findByText("Завдань поки немає")).toBeTruthy();
});

test("shows server error", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { status: 500, body: { message: "Сервер недоступний" } } }),
  );
  renderComponent(<Dashboard />);
  expect(await screen.findByText("Сервер недоступний")).toBeTruthy();
});

test("toggling a task sends PATCH request", async () => {
  const fetchMock = mockFetch({
    "/rest/v1/tasks": (options) => ({ body: options.method === "PATCH" ? [] : tasks }),
    "/rest/v1/courses": { body: [] },
  });
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  renderComponent(<Dashboard />);
  await screen.findByText("Активне завдання");

  await user.click(screen.getByRole("checkbox", { name: "Виконано: Активне завдання" }));
  await vi.waitFor(() =>
    expect(fetchMock.calls.some((c) => c.method === "PATCH" && c.url.includes("id=eq.t1"))).toBe(
      true,
    ),
  );
});

test("opens and closes the new task form", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { body: [] }, "/rest/v1/courses": { body: [] } }),
  );
  const user = userEvent.setup();
  renderComponent(<Dashboard />);

  await user.click(screen.getByRole("button", { name: /Нове завдання/ }));
  expect(screen.getByLabelText("Назва")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: /Закрити/ }));
  expect(screen.queryByLabelText("Назва")).toBeNull();
});
