import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TEST_SESSION, mockFetch, renderComponent } from "../../test/utils.jsx";
import Layout from "./Layout.jsx";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  vi.stubGlobal("fetch", mockFetch({ "/auth/v1/logout": { status: 204 } }));
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const login = (session = TEST_SESSION) =>
  localStorage.setItem("studytrack.session", JSON.stringify(session));

test("shows navigation links and user initials", () => {
  login();
  renderComponent(<Layout />, { route: "/app" });
  expect(screen.getByRole("link", { name: /Завдання/ }).getAttribute("href")).toBe("/tasks");
  expect(screen.getByRole("link", { name: /Календар/ }).getAttribute("href")).toBe("/calendar");
  expect(screen.getByRole("link", { name: /Курси/ }).getAttribute("href")).toBe("/courses");
  expect(screen.getByText("Станіслав")).toBeTruthy();
  expect(screen.getByText("С")).toBeTruthy();
});

test("falls back to email when full name is missing", () => {
  login({ ...TEST_SESSION, user: { id: "u", email: "a@b.c" } });
  renderComponent(<Layout />);
  expect(screen.getByText("a@b.c")).toBeTruthy();
});

test("logout clears the session and opens login", async () => {
  login();
  const user = userEvent.setup();
  const router = renderComponent(<Layout />, { route: "/app" });
  await user.click(screen.getByRole("button", { name: "Вийти" }));
  await screen.findByText("other page");
  expect(router.state.location.pathname).toBe("/login");
  expect(localStorage.getItem("studytrack.session")).toBeNull();
});
