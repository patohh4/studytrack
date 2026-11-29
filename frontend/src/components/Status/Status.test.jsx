import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Status from "./Status.jsx";

test("shows loading text", () => {
  render(<Status loading />);
  expect(screen.getByText("Завантаження…")).toBeTruthy();
});

test("shows error message", () => {
  render(<Status error={new Error("Помилка мережі")} />);
  expect(screen.getByText("Помилка мережі")).toBeTruthy();
});

test("shows default and custom empty text", () => {
  const { rerender } = render(<Status empty />);
  expect(screen.getByText("Нічого не знайдено")).toBeTruthy();
  rerender(<Status empty emptyText="Порожньо" />);
  expect(screen.getByText("Порожньо")).toBeTruthy();
});

test("renders nothing when there is nothing to show", () => {
  const { container } = render(<Status />);
  expect(container.firstChild).toBeNull();
});
