import { screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { TEST_SESSION, renderComponent } from "../../test/utils.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

afterEach(() => localStorage.clear());

test("redirects guests to the login page", async () => {
  const router = renderComponent(<ProtectedRoute />, { route: "/private" });
  expect(await screen.findByText("other page")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/login");
});

test("renders nested route for authorized users", () => {
  localStorage.setItem("studytrack.session", JSON.stringify(TEST_SESSION));
  renderComponent(<ProtectedRoute />, { route: "/private" });
  expect(screen.queryByText("other page")).toBeNull();
});
