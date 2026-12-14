import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true,
    expose: {
      // фейкова адреса Supabase: усі запити до неї перехоплює cy.intercept
      apiUrl: "https://e2e.supabase.test",
    },
  },
});
