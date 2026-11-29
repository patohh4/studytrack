import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import CourseCard from "./CourseCard.jsx";

test("shows name, progress and task count", () => {
  const { container } = render(<CourseCard name="Веб-технології" progress={40} tasks={5} />);
  expect(screen.getByRole("heading", { name: "Веб-технології" })).toBeTruthy();
  expect(screen.getByText("40%")).toBeTruthy();
  expect(screen.getByText("Завдань: 5")).toBeTruthy();
  expect(container.querySelector("[style]").style.width).toBe("40%");
});
