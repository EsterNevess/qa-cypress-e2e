describe("ServeRest: login e cadastro pela tela", () => {
  const usuariosCriados = [];

  afterEach(() => {
    // Limpeza pela API: o que o teste criou, o teste apaga.
    usuariosCriados.splice(0).forEach((id) => cy.excluirUsuarioPelaApi(id));
  });

  it("cliente entra na loja", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      usuariosCriados.push(u._id);
      cy.intercept("POST", "**/login").as("login");
      cy.visit("/login");
      cy.get('[data-testid="email"]').type(u.email);
      cy.get('[data-testid="senha"]').type(u.password, { log: false });
      cy.get('[data-testid="entrar"]').click();

      // O que a tela fez e o que a API respondeu são conferidos nos dois lados.
      cy.wait("@login").its("response.statusCode").should("eq", 200);
      cy.url().should("match", /\/home$/);
      cy.get("h1").should("have.text", "Serverest Store");
    });
  });

  it("administrador entra no painel administrativo", () => {
    cy.criarUsuarioPelaApi({ administrador: true }).then((u) => {
      usuariosCriados.push(u._id);
      cy.visit("/login");
      cy.get('[data-testid="email"]').type(u.email);
      cy.get('[data-testid="senha"]').type(u.password, { log: false });
      cy.get('[data-testid="entrar"]').click();
      cy.url().should("include", "/admin/home");
      cy.get("h1").should("contain.text", "Bem Vindo").and("contain.text", u.nome);
    });
  });

  it("senha errada mostra a mensagem e a API responde 401", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      usuariosCriados.push(u._id);
      cy.intercept("POST", "**/login").as("login");
      cy.visit("/login");
      cy.get('[data-testid="email"]').type(u.email);
      cy.get('[data-testid="senha"]').type("senha-errada", { log: false });
      cy.get('[data-testid="entrar"]').click();

      cy.wait("@login").its("response.statusCode").should("eq", 401);
      cy.get(".alert").should("contain.text", "Email e/ou senha inválidos");
      cy.url().should("include", "/login");
    });
  });

  it("campos vazios mostram as duas mensagens de obrigatoriedade", () => {
    cy.visit("/login");
    cy.get('[data-testid="entrar"]').click();
    cy.get(".alert").should("have.length", 2);
    cy.get(".alert").eq(0).should("contain.text", "Email é obrigatório");
    cy.get(".alert").eq(1).should("contain.text", "Password é obrigatório");
  });

  it("mostra ao usuário o erro quando o servidor falha (resposta simulada com cy.intercept)", () => {
    // O servidor de verdade não falha quando a gente quer. O intercept devolve um erro 500 sob medida
    // e o teste confere o que a TELA faz com ele, sem depender de a API estar quebrada.
    cy.intercept("POST", "**/login", { statusCode: 500, body: { message: "Erro interno simulado" } }).as("login");
    cy.visit("/login");
    cy.get('[data-testid="email"]').type("qualquer@teste.com");
    cy.get('[data-testid="senha"]').type("qualquer", { log: false });
    cy.get('[data-testid="entrar"]').click();
    cy.wait("@login").its("response.statusCode").should("eq", 500);
    cy.get(".alert").should("contain.text", "Erro interno simulado");
  });

  it("cadastra um usuário pela tela e ele passa a existir na API", () => {
    cy.novoUsuario().then((u) => {
      cy.visit("/cadastrarusuarios");
      cy.get('[data-testid="nome"]').type(u.nome);
      cy.get('[data-testid="email"]').type(u.email);
      cy.get('[data-testid="password"]').type(u.password, { log: false });
      cy.get('[data-testid="cadastrar"]').click();
      cy.url().should("match", /\/home$/);

      cy.request(`${Cypress.expose("apiUrl")}/usuarios?email=${encodeURIComponent(u.email)}`).then((r) => {
        expect(r.body.usuarios, "usuários com esse e-mail").to.have.length(1);
        expect(r.body.usuarios[0].nome).to.eq(u.nome);
        usuariosCriados.push(r.body.usuarios[0]._id);
      });
    });
  });

  it("não cadastra um e-mail que já está em uso", () => {
    cy.criarUsuarioPelaApi().then((existente) => {
      usuariosCriados.push(existente._id);
      cy.visit("/cadastrarusuarios");
      cy.get('[data-testid="nome"]').type("Outro Nome");
      cy.get('[data-testid="email"]').type(existente.email);
      cy.get('[data-testid="password"]').type("OutraSenha1", { log: false });
      cy.get('[data-testid="cadastrar"]').click();
      cy.get(".alert").should("contain.text", "Este email já está sendo usado");
    });
  });
});
