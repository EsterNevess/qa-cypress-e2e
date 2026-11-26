const api = (caminho) => `${Cypress.expose("apiUrl")}${caminho}`;

describe("API ServeRest: produtos e permissões", () => {
  let admin;
  let cliente;
  let tokenAdmin;
  let tokenCliente;
  const produtosCriados = [];

  before(() => {
    cy.criarUsuarioPelaApi({ administrador: true }).then((u) => {
      admin = u;
      cy.tokenPelaApi(u.email, u.password).then((t) => {
        tokenAdmin = t;
      });
    });
    cy.criarUsuarioPelaApi().then((u) => {
      cliente = u;
      cy.tokenPelaApi(u.email, u.password).then((t) => {
        tokenCliente = t;
      });
    });
  });

  after(() => {
    produtosCriados.splice(0).forEach((id) =>
      cy.request({ method: "DELETE", url: api(`/produtos/${id}`), headers: { Authorization: tokenAdmin }, failOnStatusCode: false })
    );
    if (admin) cy.excluirUsuarioPelaApi(admin._id);
    if (cliente) cy.excluirUsuarioPelaApi(cliente._id);
  });

  const novoProduto = () => ({ nome: `Produto API ${Date.now()}${Math.floor(Math.random() * 1000)}`, preco: 25, descricao: "criado pelo teste", quantidade: 4 });

  it("sem token, cadastrar produto devolve 401", () => {
    cy.request({ method: "POST", url: api("/produtos"), body: novoProduto(), failOnStatusCode: false }).then((r) => {
      expect(r.status).to.eq(401);
      expect(r.body.message).to.eq("Token de acesso ausente, inválido, expirado ou usuário do token não existe mais");
    });
  });

  it("cliente comum não cadastra produto: 403, rota exclusiva de administrador", () => {
    cy.request({ method: "POST", url: api("/produtos"), headers: { Authorization: tokenCliente }, body: novoProduto(), failOnStatusCode: false }).then((r) => {
      expect(r.status).to.eq(403);
      expect(r.body.message).to.eq("Rota exclusiva para administradores");
    });
  });

  it("administrador cadastra um produto (201) e ele pode ser lido (200)", () => {
    const produto = novoProduto();
    cy.request({ method: "POST", url: api("/produtos"), headers: { Authorization: tokenAdmin }, body: produto }).then((r) => {
      expect(r.status).to.eq(201);
      expect(r.body.message).to.eq("Cadastro realizado com sucesso");
      produtosCriados.push(r.body._id);
      cy.request(api(`/produtos/${r.body._id}`)).then((lido) => {
        expect(lido.status).to.eq(200);
        expect(lido.body).to.include(produto);
      });
    });
  });

  it("não permite dois produtos com o mesmo nome (400)", () => {
    const produto = novoProduto();
    cy.request({ method: "POST", url: api("/produtos"), headers: { Authorization: tokenAdmin }, body: produto }).then((r) => {
      produtosCriados.push(r.body._id);
      cy.request({ method: "POST", url: api("/produtos"), headers: { Authorization: tokenAdmin }, body: produto, failOnStatusCode: false }).then((dup) => {
        expect(dup.status).to.eq(400);
        expect(dup.body.message).to.eq("Já existe produto com esse nome");
      });
    });
  });

  it("exclui o produto (200)", () => {
    cy.request({ method: "POST", url: api("/produtos"), headers: { Authorization: tokenAdmin }, body: novoProduto() }).then((r) => {
      cy.request({ method: "DELETE", url: api(`/produtos/${r.body._id}`), headers: { Authorization: tokenAdmin } }).then((del) => {
        expect(del.status).to.eq(200);
        expect(del.body.message).to.eq("Registro excluído com sucesso");
      });
    });
  });
});
