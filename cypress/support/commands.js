// Comandos customizados: ações repetidas em vários testes, escritas uma vez só.
// Dados e limpeza passam pela API (rápida); a tela é usada só no que se quer testar nela.

const api = (caminho) => `${Cypress.expose("apiUrl")}${caminho}`;

/** Gera dados únicos de usuário, para um teste nunca esbarrar no dado de outro. */
Cypress.Commands.add("novoUsuario", ({ administrador = false } = {}) => {
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 1e4)}`;
  return cy.wrap({
    nome: `Cypress ${sufixo}`,
    email: `cypress.${sufixo}@teste.com`,
    password: "Senha@12345",
    administrador: String(administrador),
  });
});

/** Cria um usuário pela API e devolve os dados com o `_id`. */
Cypress.Commands.add("criarUsuarioPelaApi", (opcoes) => {
  return cy.novoUsuario(opcoes).then((dados) =>
    cy.request("POST", api("/usuarios"), dados).then((resposta) => {
      expect(resposta.status, "cadastro pela API").to.eq(201);
      return { ...dados, _id: resposta.body._id };
    })
  );
});

Cypress.Commands.add("excluirUsuarioPelaApi", (id) => {
  return cy.request({ method: "DELETE", url: api(`/usuarios/${id}`), failOnStatusCode: false });
});

/** Faz login pela API e devolve o token (já com "Bearer"). */
Cypress.Commands.add("tokenPelaApi", (email, password) => {
  return cy.request("POST", api("/login"), { email, password }).then((r) => r.body.authorization);
});

/**
 * Login pela tela, guardado com `cy.session`: o Cypress faz o login uma vez e restaura
 * cookies e armazenamento local nos testes seguintes, sem repetir os passos na tela.
 */
Cypress.Commands.add("loginPelaTela", (email, password) => {
  cy.session(
    [email],
    () => {
      cy.visit("/login");
      cy.get('[data-testid="email"]').type(email);
      cy.get('[data-testid="senha"]').type(password, { log: false }); // a senha não aparece no relatório
      cy.get('[data-testid="entrar"]').click();
      cy.url().should("match", /\/(admin\/)?home$/);
    },
    {
      validate() {
        // A sessão só vale se o token ainda estiver guardado.
        cy.window().its("localStorage").invoke("getItem", "serverest/userToken").should("exist");
      },
    }
  );
});
