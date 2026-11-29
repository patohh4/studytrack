import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { renderWithRouter } from "../../test/utils.jsx";
import TaskCard from "./TaskCard.jsx";

const props = { id: "t1", title: "Лабораторна", course: "Веб", due: "10 січ.", done: false };

test("shows title, course, due date and link to details", () => {
  renderWithRouter(<TaskCard {...props} />);
  expect(screen.getByRole("link", { name: "Лабораторна" }).getAttribute("href")).toBe("/tasks/t1");
  expect(screen.getByText("Веб")).toBeTruthy();
  expect(screen.getByText("10 січ.")).toBeTruthy();
});

test("shows fallback when there is no course", () => {
  renderWithRouter(<TaskCard {...props} course={undefined} />);
  expect(screen.getByText("Без курсу")).toBeTruthy();
});

test("checkbox reflects done state and calls onToggle", async () => {
  const onToggle = vi.fn();
  const user = userEvent.setup();
  renderWithRouter(<TaskCard {...props} onToggle={onToggle} />);
  const checkbox = screen.getByRole("checkbox", { name: "Виконано: Лабораторна" });
  expect(checkbox.checked).toBe(false);
  await user.click(checkbox);
  expect(onToggle).toHaveBeenCalledWith("t1", true);
});

test("works without onToggle and marks overdue / done styles", async () => {
  const user = userEvent.setup();
  const { container } = renderWithRouter(<TaskCard {...props} done overdue />);
  await user.click(screen.getByRole("checkbox"));
  expect(container.querySelector("article").className).toContain("overdue");
  expect(container.querySelector("article").className).toContain("done");
});
