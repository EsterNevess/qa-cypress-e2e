describe("ServeRest: loja", () => {
  let cliente;

  // `before` roda uma vez: cria o cliente pela API e faz o login pela tela UMA vez só.
  // Nos testes seguintes o `cy.session` restaura o login sem repetir os passos.
  before(() => {
    cy.criarUsuarioPelaApi().then((u) => {
      cliente = u;
    });
  });

  after(() => {
    if (cliente) cy.excluirUsuarioPelaApi(cliente._id);
  });

  beforeEach(() => {
    cy.loginPelaTela(cliente.email, cliente.password);
  });

  it("sem login, a loja manda o visitante para o login", () => {
    cy.clearAllLocalStorage(); // apaga a sessão restaurada pelo beforeEach
    cy.visit("/home");
    cy.url().should("include", "/login");
  });

  it("lista exatamente os produtos que a API devolve (resposta simulada por fixture)", () => {
    // A loja real tem centenas de produtos de outras pessoas, então não dá para contar nela.
    // A fixture entrega 2 produtos conhecidos, e aí a contagem é exata.
    cy.intercept("GET", "**/produtos*", { fixture: "produtos.json" }).as("produtos");
    cy.visit("/home");
    cy.wait("@produtos");
    cy.get(".card-title").should("have.length", 2);
    cy.get(".card-title").eq(0).should("have.text", "Produto de Fixture A");
    cy.get(".card-title").eq(1).should("have.text", "Produto de Fixture B");
  });

  it("pesquisa um produto, coloca na lista de compras e o vê lá", () => {
    cy.criarUsuarioPelaApi({ administrador: true }).then((admin) => {
      cy.tokenPelaApi(admin.email, admin.password).then((token) => {
        const nome = `Produto Cypress ${Date.now()}`;
        cy.request({
          method: "POST",
          url: `${Cypress.expose("apiUrl")}/produtos`,
          headers: { Authorization: token },
          body: { nome, preco: 42, descricao: "criado pelo teste", quantidade: 3 },
        }).then((criado) => {
          expect(criado.status).to.eq(201);

          cy.visit("/home");
          cy.get('[data-testid="pesquisar"]').type(nome);
          cy.get('[data-testid="botaoPesquisar"]').click();
          cy.contains(".card-title", nome).should("be.visible");
          cy.get('[data-testid="adicionarNaLista"]').first().click();

          cy.url().should("include", "/minhaListaDeProdutos");
          cy.get('[data-testid="shopping-cart-product-name"]').should("contain.text", nome);

          // limpeza: produto e administrador, pela API
          cy.request({
            method: "DELETE",
            url: `${Cypress.expose("apiUrl")}/produtos/${criado.body._id}`,
            headers: { Authorization: token },
            failOnStatusCode: false,
          });
          cy.excluirUsuarioPelaApi(admin._id);
        });
      });
    });
  });
});
