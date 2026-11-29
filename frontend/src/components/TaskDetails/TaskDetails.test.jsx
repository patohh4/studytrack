import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import TaskDetails from "./TaskDetails.jsx";

const task = {
  id: "t1",
  title: "Лабораторна №8",
  description: "Написати тести",
  due_at: "2030-01-10T10:00:00Z",
  completed_at: null,
  courses: { name: "Веб-технології" },
};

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

const open = (id = "t1") =>
  renderComponent(<TaskDetails />, { route: `/tasks/${id}`, path: "/tasks/:taskId" });
const mock = (list = [task]) =>
  mockFetch({ "/rest/v1/tasks": (o) => ({ body: o.method === "GET" || !o.method ? list : [] }) });

test("shows task information", async () => {
  vi.stubGlobal("fetch", mock());
  open();
  expect(await screen.findByRole("heading", { name: "Лабораторна №8" })).toBeTruthy();
  expect(screen.getByText("Веб-технології")).toBeTruthy();
  expect(screen.getByText("Написати тести")).toBeTruthy();
  expect(screen.getByText("В процесі")).toBeTruthy();
});

test("shows status for done and overdue tasks", async () => {
  vi.stubGlobal("fetch", mock([{ ...task, completed_at: "2026-01-01T00:00:00Z", courses: null }]));
  open();
  expect(await screen.findByText("Виконано")).toBeTruthy();
  expect(screen.getByText("Без курсу")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Повернути в роботу" })).toBeTruthy();
});

test("shows overdue status", async () => {
  vi.stubGlobal("fetch", mock([{ ...task, due_at: "2020-01-01T00:00:00Z" }]));
  open();
  expect(await screen.findByText("Прострочено")).toBeTruthy();
});

test("shows message when task does not exist", async () => {
  vi.stubGlobal("fetch", mock());
  open("unknown");
  expect(await screen.findByRole("heading", { name: "Завдання не знайдено" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /До списку завдань/ }).getAttribute("href")).toBe(
    "/tasks",
  );
});

test("shows loading and server error", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch({ "/rest/v1/tasks": { status: 500, body: { message: "Збій сервера" } } }),
  );
  open();
  expect(screen.getByText("Завантаження…")).toBeTruthy();
  expect(await screen.findByText("Збій сервера")).toBeTruthy();
});

test("mark as done sends PATCH", async () => {
  const fetchMock = mock();
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  open();
  await user.click(await screen.findByRole("button", { name: "Позначити виконаним" }));
  await vi.waitFor(() => expect(fetchMock.calls.some((c) => c.method === "PATCH")).toBe(true));
});

test("delete sends DELETE and goes to the task list", async () => {
  const fetchMock = mock();
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  const router = open();
  await user.click(await screen.findByRole("button", { name: "Видалити" }));
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/tasks"));
  expect(fetchMock.calls.some((c) => c.method === "DELETE")).toBe(true);
});

test("back button returns to the previous page", async () => {
  vi.stubGlobal("fetch", mock());
  const user = userEvent.setup();
  const router = open();
  await user.click(await screen.findByRole("button", { name: /Назад/ }));
  expect(router.state.historyAction).toBeTruthy();
});
