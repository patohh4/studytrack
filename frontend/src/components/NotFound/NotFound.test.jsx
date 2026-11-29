import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderWithRouter } from "../../test/utils.jsx";
import NotFound from "./NotFound.jsx";

test("shows 404 message and link to tasks", () => {
  renderWithRouter(<NotFound />);
  expect(screen.getByText("404")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Сторінку не знайдено" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "На головну" }).getAttribute("href")).toBe("/tasks");
});
