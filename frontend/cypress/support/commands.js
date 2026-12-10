// Власні команди Cypress для StudyTrack.
// Бекенд (Supabase REST + Auth) повністю замоканий через cy.intercept,
// тому тести не залежать від мережі та реальної бази даних.

const API = () => Cypress.expose("apiUrl");

/** Фіксована «сьогоднішня» дата, щоб статуси й календар не залежали від дня запуску. */
export const NOW = new Date(2026, 11, 10, 9, 0, 0); // 10 грудня 2026, 09:00

/** Пошук елемента за атрибутом data-cy (рекомендований спосіб у документації Cypress). */
Cypress.Commands.add("getByCy", (name, options) => cy.get(`[data-cy="${name}"]`, options));

/**
 * Мок API з пам'яттю: POST/PATCH/DELETE змінюють «базу»,
 * а наступний GET повертає вже оновлені дані — як справжній сервер.
 */
Cypress.Commands.add("mockApi", ({ tasks = [], courses = [] } = {}) => {
  const db = { tasks: structuredClone(tasks), courses: structuredClone(courses) };
  let nextId = 100;

  const withCourse = (task) => {
    const course = db.courses.find((item) => item.id === task.course_id);
    return { ...task, courses: course ? { name: course.name, color: course.color } : null };
  };
  const idFrom = (url) => new URL(url).searchParams.get("id")?.replace("eq.", "");

  // як і Supabase (order=due_at.asc.nullslast), віддаємо завдання за терміном
  const byDue = (a, b) => (a.due_at ?? "9999").localeCompare(b.due_at ?? "9999");

  cy.intercept("GET", `${API()}/rest/v1/tasks*`, (req) => {
    req.reply([...db.tasks].sort(byDue).map(withCourse));
  }).as("getTasks");

  cy.intercept("POST", `${API()}/rest/v1/tasks*`, (req) => {
    const task = { id: `t${nextId++}`, completed_at: null, description: null, ...req.body };
    db.tasks.push(task);
    req.reply(201, [withCourse(task)]);
  }).as("createTask");

  cy.intercept("PATCH", `${API()}/rest/v1/tasks*`, (req) => {
    const task = db.tasks.find((item) => item.id === idFrom(req.url));
    Object.assign(task, req.body);
    req.reply([withCourse(task)]);
  }).as("updateTask");

  cy.intercept("DELETE", `${API()}/rest/v1/tasks*`, (req) => {
    db.tasks = db.tasks.filter((item) => item.id !== idFrom(req.url));
    req.reply(204);
  }).as("deleteTask");

  cy.intercept("GET", `${API()}/rest/v1/courses*`, (req) => {
    req.reply(db.courses);
  }).as("getCourses");

  cy.intercept("POST", `${API()}/rest/v1/courses*`, (req) => {
    const course = { id: `c${nextId++}`, color: null, ...req.body };
    db.courses.push(course);
    req.reply(201, [course]);
  }).as("createCourse");

  cy.intercept("POST", `${API()}/auth/v1/logout*`, { statusCode: 204 }).as("logout");

  return cy.wrap(db, { log: false });
});

/**
 * Відкриває сторінку вже залогіненим користувачем:
 * кладе сесію в localStorage до завантаження застосунку і «заморожує» дату.
 */
Cypress.Commands.add("visitAsUser", (path = "/tasks") => {
  cy.fixture("session.json").then((session) => {
    cy.clock(NOW, ["Date"]);
    cy.visit(path, {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          "studytrack.session",
          JSON.stringify({ ...session, expires_at: Math.floor(NOW.getTime() / 1000) + 3600 }),
        );
      },
    });
  });
});

/** Вхід через форму логіну (email + пароль). */
Cypress.Commands.add("loginWithForm", (email, password) => {
  cy.get('input[type="email"]').type(email);
  cy.get('input[type="password"]').type(password, { log: false });
  cy.get('button[type="submit"]').click();
});
