// Testes de API: sem navegador, só requisições. São bem mais rápidos que os de tela.
const api = (caminho) => `${Cypress.expose("apiUrl")}${caminho}`;

describe("API ServeRest: usuários", () => {
  const criados = [];

  afterEach(() => {
    criados.splice(0).forEach((id) => cy.excluirUsuarioPelaApi(id));
  });

  it("cadastra um usuário (201) e devolve o _id", () => {
    cy.novoUsuario().then((dados) => {
      cy.request("POST", api("/usuarios"), dados).then((r) => {
        expect(r.status).to.eq(201);
        expect(r.body.message).to.eq("Cadastro realizado com sucesso");
        expect(r.body._id).to.be.a("string").and.not.be.empty;
        criados.push(r.body._id);
      });
    });
  });

  it("recusa um e-mail que já existe (400)", () => {
    cy.criarUsuarioPelaApi().then((existente) => {
      criados.push(existente._id);
      const { _id, ...dados } = existente; // o `_id` não faz parte do corpo de um cadastro
      cy.request({ method: "POST", url: api("/usuarios"), body: { ...dados, nome: "Outro" }, failOnStatusCode: false }).then((r) => {
        expect(r.status).to.eq(400);
        expect(r.body.message).to.eq("Este email já está sendo usado");
      });
    });
  });

  it("recusa cadastro sem nome, dizendo qual campo faltou (400)", () => {
    cy.request({
      method: "POST",
      url: api("/usuarios"),
      body: { email: "sem.nome@teste.com", password: "Senha@123", administrador: "false" },
      failOnStatusCode: false,
    }).then((r) => {
      expect(r.status).to.eq(400);
      expect(r.body).to.deep.eq({ nome: "nome é obrigatório" });
    });
  });

  it("recusa e-mail em formato inválido (400)", () => {
    cy.request({
      method: "POST",
      url: api("/usuarios"),
      body: { nome: "Teste", email: "isto-nao-e-email", password: "Senha@123", administrador: "false" },
      failOnStatusCode: false,
    }).then((r) => {
      expect(r.status).to.eq(400);
      expect(r.body.email).to.eq("email deve ser um email válido");
    });
  });

  it("busca o usuário pelo _id (200) com os campos esperados", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      criados.push(u._id);
      cy.request(api(`/usuarios/${u._id}`)).then((r) => {
        expect(r.status).to.eq(200);
        expect(r.body).to.include({ nome: u.nome, email: u.email, administrador: "false", _id: u._id });
      });
    });
  });

  it("filtra a listagem pelo e-mail e acha exatamente um usuário", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      criados.push(u._id);
      cy.request(api(`/usuarios?email=${encodeURIComponent(u.email)}`)).then((r) => {
        expect(r.status).to.eq(200);
        expect(r.body.quantidade).to.eq(1);
        expect(r.body.usuarios[0]._id).to.eq(u._id);
      });
    });
  });

  it("edita o nome do usuário (200) e a busca mostra o nome novo", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      criados.push(u._id);
      const { _id, ...dados } = u;
      cy.request("PUT", api(`/usuarios/${_id}`), { ...dados, nome: "Nome Editado" }).then((r) => {
        expect(r.status).to.eq(200);
        expect(r.body.message).to.eq("Registro alterado com sucesso");
      });
      cy.request(api(`/usuarios/${_id}`)).its("body.nome").should("eq", "Nome Editado");
    });
  });

  it("exclui o usuário (200) e depois ele não é mais encontrado (400)", () => {
    cy.criarUsuarioPelaApi().then((u) => {
      cy.request("DELETE", api(`/usuarios/${u._id}`)).then((r) => {
        expect(r.status).to.eq(200);
        expect(r.body.message).to.eq("Registro excluído com sucesso");
      });
      cy.request({ url: api(`/usuarios/${u._id}`), failOnStatusCode: false }).then((r) => {
        expect(r.status).to.eq(400);
        expect(r.body.message).to.eq("Usuário não encontrado");
      });
    });
  });
});
