const api = (caminho) => `${Cypress.expose("apiUrl")}${caminho}`;

describe("API ServeRest: login", () => {
  let usuario;

  before(() => {
    cy.criarUsuarioPelaApi().then((u) => {
      usuario = u;
    });
  });

  after(() => {
    if (usuario) cy.excluirUsuarioPelaApi(usuario._id);
  });

  it("login válido devolve 200 e um token Bearer", () => {
    cy.request("POST", api("/login"), { email: usuario.email, password: usuario.password }).then((r) => {
      expect(r.status).to.eq(200);
      expect(r.body.message).to.eq("Login realizado com sucesso");
      expect(r.body.authorization).to.match(/^Bearer .+/);
    });
  });

  it("senha errada devolve 401, sem token", () => {
    cy.request({ method: "POST", url: api("/login"), body: { email: usuario.email, password: "errada" }, failOnStatusCode: false }).then((r) => {
      expect(r.status).to.eq(401);
      expect(r.body.message).to.eq("Email e/ou senha inválidos");
      expect(r.body).not.to.have.property("authorization");
    });
  });

  it("e-mail que não existe devolve a mesma mensagem da senha errada (401)", () => {
    // Boa prática de segurança: não revelar se o e-mail existe ou não.
    cy.request({ method: "POST", url: api("/login"), body: { email: "nao.existe@teste.com", password: "qualquer" }, failOnStatusCode: false }).then((r) => {
      expect(r.status).to.eq(401);
      expect(r.body.message).to.eq("Email e/ou senha inválidos");
    });
  });

  it("corpo vazio devolve 400 e aponta os dois campos obrigatórios", () => {
    cy.request({ method: "POST", url: api("/login"), body: {}, failOnStatusCode: false }).then((r) => {
      expect(r.status).to.eq(400);
      expect(r.body).to.deep.eq({ email: "email é obrigatório", password: "password é obrigatório" });
    });
  });
});
