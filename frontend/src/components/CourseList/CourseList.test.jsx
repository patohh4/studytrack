import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import CourseList from "./CourseList.jsx";

const courses = [{ id: "c1", name: "Веб-технології" }];
const tasks = [
  { id: "t1", course_id: "c1", completed_at: "2026-01-01T00:00:00Z" },
  { id: "t2", course_id: "c1", completed_at: null },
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

test("shows courses with progress", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/courses": { body: courses }, "/rest/v1/tasks": { body: tasks } }),
  );
  renderComponent(<CourseList />);
  expect(await screen.findByRole("heading", { name: "Веб-технології" })).toBeTruthy();
  expect(await screen.findByText("50%")).toBeTruthy();
  expect(screen.getByText("Завдань: 2")).toBeTruthy();
});

test("shows empty text and server error", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/courses": { body: [] }, "/rest/v1/tasks": { body: [] } }),
  );
  renderComponent(<CourseList />);
  expect(await screen.findByText("Курсів поки немає")).toBeTruthy();
});

test("shows error when loading fails", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({
      "/rest/v1/courses": { status: 500, body: { message: "Помилка курсів" } },
      "/rest/v1/tasks": { body: [] },
    }),
  );
  renderComponent(<CourseList />);
  expect(await screen.findByText("Помилка курсів")).toBeTruthy();
});

test("ignores blank name and creates a course", async () => {
  const fetchMock = mockFetch({
    "/rest/v1/courses": (o) => ({ body: o.method === "POST" ? [{ id: "c2" }] : courses }),
    "/rest/v1/tasks": { body: [] },
  });
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  renderComponent(<CourseList />);
  await screen.findByRole("heading", { name: "Веб-технології" });
  const input = screen.getByLabelText("Назва нового курсу");

  await user.type(input, "   ");
  await user.click(screen.getByRole("button", { name: /Додати курс/ }));
  expect(fetchMock.calls.some((c) => c.method === "POST")).toBe(false);

  await user.clear(input);
  await user.type(input, "Бази даних");
  await user.click(screen.getByRole("button", { name: /Додати курс/ }));
  await vi.waitFor(() => expect(fetchMock.calls.some((c) => c.method === "POST")).toBe(true));
  await vi.waitFor(() => expect(input.value).toBe(""));
});

test("shows error when course creation fails", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({
      "/rest/v1/courses": (o) =>
        o.method === "POST" ? { status: 400, body: { message: "Курс вже існує" } } : { body: [] },
      "/rest/v1/tasks": { body: [] },
    }),
  );
  const user = userEvent.setup();
  renderComponent(<CourseList />);
  await user.type(screen.getByLabelText("Назва нового курсу"), "Дублікат");
  await user.click(screen.getByRole("button", { name: /Додати курс/ }));
  expect(await screen.findByText("Курс вже існує")).toBeTruthy();
});
