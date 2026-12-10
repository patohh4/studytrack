describe("Сторінка завдання", () => {
  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => {
      cy.fixture("courses.json").then((courses) => cy.mockApi({ tasks, courses }));
    });
  });

  it("відкриває деталі завдання зі списку", () => {
    cy.visitAsUser("/tasks");
    cy.contains("a", "Лабораторна №9 — e2e-тести").click();

    cy.location("pathname").should("eq", "/tasks/t1");
    cy.contains("h1", "Лабораторна №9 — e2e-тести");
    cy.contains("Веб-програмування");
    cy.contains("Покрити основні сценарії тестами Cypress");
    cy.getByCy("task-status").should("have.text", "В процесі");
  });

  it("показує статус «Прострочено» для завдання з минулим терміном", () => {
    cy.visitAsUser("/tasks/t2");
    cy.getByCy("task-status").should("have.text", "Прострочено");
  });

  it("позначає завдання виконаним і повертає в роботу", () => {
    cy.visitAsUser("/tasks/t1");

    cy.getByCy("task-toggle").should("have.text", "Позначити виконаним").click();
    cy.wait("@updateTask");
    cy.getByCy("task-status").should("have.text", "Виконано");

    cy.getByCy("task-toggle").should("have.text", "Повернути в роботу").click();
    cy.wait("@updateTask").its("request.body.completed_at").should("be.null");
    cy.getByCy("task-status").should("have.text", "В процесі");
  });

  it("видаляє завдання і повертає до списку", () => {
    cy.visitAsUser("/tasks/t2");
    cy.getByCy("task-delete").click();

    cy.wait("@deleteTask").its("request.url").should("include", "id=eq.t2");
    cy.location("pathname").should("eq", "/tasks");
    cy.getByCy("task-card").should("have.length", 2);
    cy.contains("Звіт ЛР6 з мереж").should("not.exist");
  });

  it("повідомляє, якщо завдання не існує", () => {
    cy.visitAsUser("/tasks/unknown");
    cy.contains("h1", "Завдання не знайдено");
    cy.contains("a", "До списку завдань").click();
    cy.location("pathname").should("eq", "/tasks");
  });
});
