const { defineConfig } = require("cypress");
const { allureCypress } = require("allure-cypress/reporter");

module.exports = defineConfig({
  e2e: {
    // O front do ServeRest é o endereço base. O TodoMVC e a API usam os endereços completos em `expose`.
    baseUrl: "https://front.serverest.dev",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 10000,
    // Sem retentativas de propósito: um teste que só passa na segunda vez é um teste instável,
    // e esconder isso não ajuda ninguém. Se ele falha, o relatório mostra.
    retries: { runMode: 0, openMode: 0 },
    expose: {
      apiUrl: "https://serverest.dev",
      todoUrl: "https://todomvc.com/examples/react/dist/",
    },
    setupNodeEvents(on, config) {
      allureCypress(on, config, { resultsDir: "allure-results" });
      return config;
    },
  },
});
