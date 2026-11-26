import { todo } from "../../support/pages/todomvc";

describe("TodoMVC: lista de tarefas", () => {
  beforeEach(() => {
    todo.abrir();
  });

  it("começa sem nenhuma tarefa", () => {
    cy.get('[data-testid="todo-item"]').should("not.exist");
  });

  it("adiciona uma tarefa e mostra o contador", () => {
    todo.adicionar("comprar pão");
    todo.itens().should("have.length", 1);
    todo.rotulos().first().should("have.text", "comprar pão");
    todo.contador().should("contain", "1 item left");
  });

  it("mantém a ordem em que as tarefas foram adicionadas", () => {
    todo.adicionar("primeira", "segunda", "terceira");
    todo.rotulos().then(($r) => {
      expect([...$r].map((e) => e.textContent)).to.deep.eq(["primeira", "segunda", "terceira"]);
    });
    todo.contador().should("contain", "3 items left");
  });

  it("apara os espaços das pontas do texto", () => {
    todo.adicionar("   estudar Cypress   ");
    todo.rotulos().first().should("have.text", "estudar Cypress");
  });

  it("não adiciona tarefa vazia nem só com espaços", () => {
    todo.entrada().type("{enter}");
    todo.entrada().type("     {enter}");
    cy.get('[data-testid="todo-item"]').should("not.exist");
  });

  it("conclui uma tarefa: ela fica marcada e o contador diminui", () => {
    todo.adicionar("lavar o carro", "regar as plantas");
    todo.concluir("lavar o carro");
    todo.item("lavar o carro").should("have.class", "completed");
    todo.item("regar as plantas").should("not.have.class", "completed");
    todo.contador().should("contain", "1 item left");
    todo.botaoLimparConcluidos().should("be.visible");
  });

  it("desmarcar uma tarefa concluída a reativa", () => {
    todo.adicionar("ler um livro");
    todo.concluir("ler um livro").desconcluir("ler um livro");
    todo.item("ler um livro").should("not.have.class", "completed");
    todo.contador().should("contain", "1 item left");
  });

  it("filtra por Active, Completed e All", () => {
    todo.adicionar("ativa", "feita");
    todo.concluir("feita");

    todo.filtrar("Active");
    cy.location("hash").should("eq", "#/active");
    todo.rotulos().should("have.length", 1).first().should("have.text", "ativa");

    todo.filtrar("Completed");
    cy.location("hash").should("eq", "#/completed");
    todo.rotulos().should("have.length", 1).first().should("have.text", "feita");

    todo.filtrar("All");
    todo.rotulos().should("have.length", 2);
  });

  it("remove uma tarefa", () => {
    todo.adicionar("sai", "fica");
    todo.remover("sai");
    todo.rotulos().should("have.length", 1).first().should("have.text", "fica");
    todo.contador().should("contain", "1 item left");
  });

  it("'Clear completed' remove só as concluídas", () => {
    todo.adicionar("a", "b", "c");
    todo.concluir("a").concluir("c");
    todo.botaoLimparConcluidos().click();
    todo.rotulos().should("have.length", 1).first().should("have.text", "b");
    // O botão não sai do HTML: o app só o esconde (atributo `hidden`) quando não há concluídas.
    todo.botaoLimparConcluidos().should("not.be.visible");
  });

  it("o marcador geral conclui todas as tarefas de uma vez", () => {
    todo.adicionar("x", "y", "z");
    todo.marcarTodos().check({ force: true });
    todo.itens().each(($i) => expect($i).to.have.class("completed"));
    todo.contador().should("contain", "0 items left");
  });
});
