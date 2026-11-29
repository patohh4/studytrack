import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import Button from "./Button.jsx";

test("renders children and default variant", () => {
  render(<Button>Зберегти</Button>);
  const button = screen.getByRole("button", { name: "Зберегти" });
  expect(button.className).toContain("primary");
});

test("applies the given variant and icon", () => {
  render(
    <Button variant="secondary" icon="add">
      Додати
    </Button>,
  );
  expect(screen.getByRole("button").className).toContain("secondary");
  expect(screen.getByText("add")).toBeTruthy();
});

test("calls onClick and respects disabled", async () => {
  const onClick = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Button onClick={onClick}>Ок</Button>);
  await user.click(screen.getByRole("button"));
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(
    <Button onClick={onClick} disabled>
      Ок
    </Button>,
  );
  await user.click(screen.getByRole("button"));
  expect(onClick).toHaveBeenCalledTimes(1);
});
