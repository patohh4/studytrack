describe("Список завдань", () => {
  const API = Cypress.expose("apiUrl");

  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => {
      cy.fixture("courses.json").then((courses) => cy.mockApi({ tasks, courses }));
    });
  });

  it("завантажує завдання та рахує статистику", () => {
    cy.visitAsUser("/tasks");
    cy.wait("@getTasks").its("request.headers.authorization").should("eq", "Bearer e2e-token");

    cy.getByCy("task-card").should("have.length", 3);
    // сортування за терміном: найраніший дедлайн — першим
    cy.getByCy("task-card").first().should("contain", "Лабораторна №8");
    cy.getByCy("task-card").last().should("contain", "Лабораторна №9");
    cy.getByCy("stat").eq(0).should("contain", "3").and("contain", "Усього завдань");
    cy.getByCy("stat").eq(1).should("contain", "1").and("contain", "Виконано");
    cy.getByCy("stat").eq(2).should("contain", "1").and("contain", "Прострочено");
  });

  it("фільтрує активні та виконані завдання", () => {
    cy.visitAsUser("/tasks");

    cy.getByCy("filter-active").click();
    cy.getByCy("filter-active").should("have.attr", "aria-selected", "true");
    cy.getByCy("task-card").should("have.length", 2);

    cy.getByCy("filter-done").click();
    cy.getByCy("task-card").should("have.length", 1).and("contain", "Лабораторна №8");

    cy.getByCy("filter-all").click();
    cy.getByCy("task-card").should("have.length", 3);
  });

  it("створює нове завдання через форму", () => {
    cy.visitAsUser("/tasks");
    cy.getByCy("toggle-task-form").click();

    cy.getByCy("task-form").within(() => {
      cy.getByCy("task-title").type("Підготуватися до захисту ЛР9");
      cy.getByCy("task-due").type("2026-12-20");
      cy.getByCy("task-course").select("Веб-програмування");
      cy.getByCy("task-submit").click();
    });

    cy.wait("@createTask").its("request.body").should("include", {
      user_id: "user-1",
      title: "Підготуватися до захисту ЛР9",
      course_id: "c1",
    });
    cy.getByCy("task-form").should("not.exist");
    cy.getByCy("task-card").should("have.length", 4);
    cy.contains('[data-cy="task-card"]', "Підготуватися до захисту ЛР9").should(
      "contain",
      "Веб-програмування",
    );
  });

  it("не відправляє форму з порожньою назвою", () => {
    cy.visitAsUser("/tasks");
    cy.getByCy("toggle-task-form").click();
    cy.getByCy("task-submit").click();

    cy.getByCy("task-title").then(($input) => {
      expect($input[0].validity.valueMissing).to.equal(true);
    });
    cy.get("@createTask.all").should("have.length", 0);
  });

  it("позначає завдання виконаним через чекбокс", () => {
    cy.visitAsUser("/tasks");
    cy.contains('[data-cy="task-card"]', "Лабораторна №9").within(() => {
      cy.getByCy("task-toggle").should("not.be.checked").check();
    });

    cy.wait("@updateTask").then(({ request }) => {
      expect(request.url).to.include("id=eq.t1");
      expect(request.body.completed_at).to.be.a("string");
    });
    cy.contains('[data-cy="task-card"]', "Лабораторна №9")
      .find('[data-cy="task-toggle"]')
      .should("be.checked");
    cy.getByCy("stat").eq(1).should("contain", "2");
  });

  it("показує порожній стан, коли завдань немає", () => {
    cy.mockApi({ tasks: [] });
    cy.visitAsUser("/tasks");
    cy.contains("Завдань поки немає");
    cy.getByCy("task-card").should("not.exist");
  });

  it("показує помилку, якщо сервер недоступний", () => {
    cy.intercept("GET", `${API}/rest/v1/tasks*`, {
      statusCode: 500,
      body: { message: "Сервер тимчасово недоступний" },
    });
    cy.visitAsUser("/tasks");
    // React Query робить 3 повторні спроби, тому чекаємо довше
    cy.contains("Сервер тимчасово недоступний", { timeout: 15000 });
  });
});
