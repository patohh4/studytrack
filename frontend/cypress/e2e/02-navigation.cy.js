describe("Навігація", () => {
  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => {
      cy.fixture("courses.json").then((courses) => cy.mockApi({ tasks, courses }));
    });
  });

  it("корінь сайту відкриває список завдань", () => {
    cy.visitAsUser("/");
    cy.location("pathname").should("eq", "/tasks");
    cy.contains("h1", "Завдання");
  });

  it("бічне меню перемикає сторінки і підсвічує активний пункт", () => {
    cy.visitAsUser("/tasks");
    cy.getByCy("user-name").should("have.text", "Станіслав Руснак");

    const pages = [
      { link: "nav-calendar", path: "/calendar", heading: "Грудень 2026" },
      { link: "nav-courses", path: "/courses", heading: "Курси" },
      { link: "nav-tasks", path: "/tasks", heading: "Завдання" },
    ];

    pages.forEach(({ link, path, heading }) => {
      cy.getByCy(link).click();
      cy.location("pathname").should("eq", path);
      cy.contains("h1", heading);
      cy.getByCy(link).should("have.attr", "aria-current", "page");
    });
  });

  it("кнопки браузера «назад» і «вперед» працюють", () => {
    cy.visitAsUser("/tasks");
    cy.getByCy("nav-courses").click();
    cy.go("back");
    cy.location("pathname").should("eq", "/tasks");
    cy.go("forward");
    cy.location("pathname").should("eq", "/courses");
  });

  it("залогіненого користувача зі сторінки входу перекидає на завдання", () => {
    cy.visitAsUser("/login");
    cy.location("pathname").should("eq", "/tasks");
  });

  it("показує сторінку 404 для невідомої адреси", () => {
    cy.visitAsUser("/nowhere");
    cy.contains("h1", "Сторінку не знайдено");
    cy.contains("a", "На головну").click();
    cy.location("pathname").should("eq", "/tasks");
  });
});
