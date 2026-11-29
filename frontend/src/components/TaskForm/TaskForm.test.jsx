import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import TaskForm from "./TaskForm.jsx";

const courses = [{ id: "c1", name: "Веб-технології" }];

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

const handlers = (post = { body: [{ id: "new" }] }) => ({
  "/rest/v1/courses": { body: courses },
  "/rest/v1/tasks": (options) => (options.method === "POST" ? post : { body: [] }),
});

test("loads courses into the select", async () => {
  vi.stubGlobal("fetch", mockFetch(handlers()));
  renderComponent(<TaskForm />);
  expect(await screen.findByRole("option", { name: "Веб-технології" })).toBeTruthy();
  expect(screen.getByRole("option", { name: "Без курсу" })).toBeTruthy();
});

test("does not send blank title", async () => {
  const fetchMock = mockFetch(handlers());
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  renderComponent(<TaskForm />);
  await screen.findByRole("option", { name: "Веб-технології" });

  await user.type(screen.getByLabelText("Назва"), "   ");
  await user.click(screen.getByRole("button", { name: "Додати завдання" }));
  expect(fetchMock.calls.some((c) => c.method === "POST")).toBe(false);
});

test("creates a task, clears the form and calls onDone", async () => {
  const fetchMock = mockFetch(handlers());
  vi.stubGlobal("fetch", fetchMock);
  const onDone = vi.fn();
  const user = userEvent.setup();
  renderComponent(<TaskForm onDone={onDone} />);
  await screen.findByRole("option", { name: "Веб-технології" });

  await user.type(screen.getByLabelText("Назва"), "  Нове завдання ");
  await user.type(screen.getByLabelText("Термін"), "2030-05-20");
  await user.selectOptions(screen.getByLabelText("Курс"), "c1");
  await user.click(screen.getByRole("button", { name: "Додати завдання" }));

  await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  const post = fetchMock.calls.find((c) => c.method === "POST");
  const body = typeof post.body === "string" ? JSON.parse(post.body) : post.body;
  expect(body.title).toBe("Нове завдання");
  expect(body.course_id).toBe("c1");
  expect(body.due_at).toContain("2030-05-2");
  expect(screen.getByLabelText("Назва").value).toBe("");
});

test("shows server error", async () => {
  vi.stubGlobal(
    "fetch",
    mockFetch(handlers({ status: 400, body: { message: "Не вдалося зберегти" } })),
  );
  const user = userEvent.setup();
  renderComponent(<TaskForm />);
  await user.type(screen.getByLabelText("Назва"), "Тест");
  await user.click(screen.getByRole("button", { name: "Додати завдання" }));
  expect(await screen.findByText("Не вдалося зберегти")).toBeTruthy();
});
