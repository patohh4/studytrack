describe("Курси", () => {
  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => {
      cy.fixture("courses.json").then((courses) => cy.mockApi({ tasks, courses }));
    });
  });

  it("показує курси з прогресом виконання завдань", () => {
    cy.visitAsUser("/courses");

    cy.getByCy("course-card").should("have.length", 2);
    cy.contains('[data-cy="course-card"]', "Веб-програмування")
      .should("contain", "50%")
      .and("contain", "Завдань: 2");
    cy.contains('[data-cy="course-card"]', "Комп'ютерні мережі")
      .should("contain", "0%")
      .and("contain", "Завдань: 1");
  });

  it("додає новий курс", () => {
    cy.visitAsUser("/courses");
    cy.get('input[aria-label="Назва нового курсу"]').type("Бази даних");
    cy.contains("button", "Додати курс").click();

    cy.wait("@createCourse").its("request.body").should("deep.equal", {
      user_id: "user-1",
      name: "Бази даних",
    });
    cy.getByCy("course-card").should("have.length", 3);
    cy.get('input[aria-label="Назва нового курсу"]').should("have.value", "");
  });

  it("новий курс з'являється у формі створення завдання", () => {
    cy.visitAsUser("/courses");
    cy.get('input[aria-label="Назва нового курсу"]').type("Бази даних{enter}");
    cy.wait("@createCourse");

    cy.getByCy("nav-tasks").click();
    cy.getByCy("toggle-task-form").click();
    cy.getByCy("task-course").find("option").should("contain", "Бази даних");
  });

  it("показує порожній стан, коли курсів немає", () => {
    cy.mockApi({ tasks: [], courses: [] });
    cy.visitAsUser("/courses");
    cy.contains("Курсів поки немає");
  });
});
