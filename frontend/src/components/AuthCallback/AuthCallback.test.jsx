import { screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mockFetch, renderComponent } from "../../test/utils.jsx";
import AuthCallback from "./AuthCallback.jsx";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
});

afterEach(() => {
  localStorage.clear();
  window.location.hash = "";
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("shows an error when the link has no token", async () => {
  window.location.hash = "";
  renderComponent(<AuthCallback />, { route: "/auth/callback" });
  expect(await screen.findByText(/У посиланні немає токена доступу/)).toBeTruthy();
});

test("completes login and redirects to tasks", async () => {
  vi.stubGlobal("fetch", mockFetch({ "/auth/v1/user": { body: { id: "u1", email: "a@b.c" } } }));
  window.location.hash = "#access_token=jwt&refresh_token=r&expires_in=3600";
  const router = renderComponent(<AuthCallback />, { route: "/auth/callback" });
  expect(screen.getByText("Завершуємо вхід…")).toBeTruthy();
  await screen.findByText("other page");
  expect(router.state.location.pathname).toBe("/tasks");
  expect(JSON.parse(localStorage.getItem("studytrack.session")).access_token).toBe("jwt");
});
