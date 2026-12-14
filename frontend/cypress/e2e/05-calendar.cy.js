describe("Календар", () => {
  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => {
      cy.fixture("courses.json").then((courses) => cy.mockApi({ tasks, courses }));
    });
    cy.visitAsUser("/calendar");
  });

  it("показує поточний місяць і дедлайни у потрібних днях", () => {
    cy.contains("h1", "Грудень 2026");
    cy.getByCy("day-15").should("contain", "Лабораторна №9 — e2e-тести");
    cy.getByCy("day-5").should("contain", "Звіт ЛР6 з мереж");
    cy.getByCy("calendar-event").should("have.length", 3);
  });

  it("перемикає місяці вперед і назад", () => {
    cy.get('[aria-label="Наступний місяць"]').click();
    cy.contains("h1", "Січень 2027");
    cy.getByCy("calendar-event").should("not.exist");

    cy.get('[aria-label="Попередній місяць"]').click();
    cy.get('[aria-label="Попередній місяць"]').click();
    cy.contains("h1", "Листопад 2026");
  });

  it("відкриває завдання по кліку на подію", () => {
    cy.getByCy("day-15").find('[data-cy="calendar-event"]').click();
    cy.location("pathname").should("eq", "/tasks/t1");
    cy.contains("h1", "Лабораторна №9 — e2e-тести");
  });
});
