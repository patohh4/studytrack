describe("Автентифікація", () => {
  const API = Cypress.expose("apiUrl");

  beforeEach(() => {
    cy.fixture("tasks.json").then((tasks) => cy.mockApi({ tasks }));
  });

  it("гостя з захищеної сторінки перекидає на /login", () => {
    cy.visit("/tasks");
    cy.location("pathname").should("eq", "/login");
    cy.contains("h1", "Повернись до своїх цілей.");
    cy.contains("h2", "Увійти в акаунт");
  });

  it("показує помилку сервера при неправильному паролі", () => {
    cy.intercept("POST", `${API}/auth/v1/token*`, {
      statusCode: 400,
      body: { error_description: "Invalid login credentials" },
    }).as("signIn");

    cy.visit("/login");
    cy.loginWithForm("stas@uzhnu.edu.ua", "wrong-password");

    cy.wait("@signIn");
    cy.getByCy("auth-error").should("have.text", "Invalid login credentials");
    cy.location("pathname").should("eq", "/login");
  });

  it("входить за email і паролем та зберігає сесію", () => {
    cy.fixture("session.json").then((session) => {
      cy.intercept("POST", `${API}/auth/v1/token?grant_type=password`, { body: session }).as(
        "signIn",
      );
    });

    cy.visit("/login");
    cy.loginWithForm("stas@uzhnu.edu.ua", "secret123");

    cy.wait("@signIn").its("request.body").should("deep.equal", {
      email: "stas@uzhnu.edu.ua",
      password: "secret123",
    });
    cy.location("pathname").should("eq", "/tasks");
    cy.contains("h1", "Завдання");
    cy.window()
      .its("localStorage")
      .invoke("getItem", "studytrack.session")
      .should("contain", "e2e-token");
  });

  it("реєструє нового користувача і просить підтвердити пошту", () => {
    cy.intercept("POST", `${API}/auth/v1/signup`, {
      body: { id: "user-2", email: "new@uzhnu.edu.ua" },
    }).as("signUp");

    cy.visit("/login");
    cy.getByCy("auth-switch").click();
    cy.contains("h2", "Створити акаунт");
    cy.get('input[type="text"]').type("Новий Студент");
    cy.loginWithForm("new@uzhnu.edu.ua", "secret123");

    cy.wait("@signUp")
      .its("request.body")
      .should("deep.include", { email: "new@uzhnu.edu.ua" })
      .its("data.full_name")
      .should("eq", "Новий Студент");
    cy.getByCy("auth-message").should("contain", "Підтвердіть пошту");
    cy.contains("h2", "Увійти в акаунт");
  });

  it("завершує вхід через Google на сторінці /auth/callback", () => {
    cy.fixture("session.json").then(({ user }) => {
      cy.intercept("GET", `${API}/auth/v1/user`, { body: user }).as("getUser");
    });

    cy.visit("/auth/callback#access_token=google-token&refresh_token=r1&expires_in=3600");

    cy.wait("@getUser").its("request.headers.authorization").should("eq", "Bearer google-token");
    cy.location("pathname").should("eq", "/tasks");
    cy.location("hash").should("be.empty");
    cy.getByCy("user-name").should("have.text", "Станіслав Руснак");
  });

  it("виходить з акаунта і очищає сесію", () => {
    cy.visitAsUser("/tasks");
    cy.getByCy("logout").click();

    cy.wait("@logout");
    cy.location("pathname").should("eq", "/login");
    cy.window().its("localStorage").invoke("getItem", "studytrack.session").should("be.null");

    // після виходу захищені сторінки знову недоступні
    cy.visit("/courses");
    cy.location("pathname").should("eq", "/login");
  });
});
