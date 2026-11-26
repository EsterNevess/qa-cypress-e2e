// Page Object do TodoMVC: onde ficam os elementos e o que se faz com eles.
// Os testes dizem O QUE esperam; este arquivo diz COMO chegar lá.

export const todo = {
  abrir() {
    cy.visit(Cypress.expose("todoUrl"));
    return todo;
  },

  entrada: () => cy.get('[data-testid="text-input"]').first(),
  itens: () => cy.get('[data-testid="todo-item"]'),
  rotulos: () => cy.get('[data-testid="todo-item-label"]'),
  contador: () => cy.get(".todo-count"),
  botaoLimparConcluidos: () => cy.get(".clear-completed"),
  marcarTodos: () => cy.get('[data-testid="toggle-all"]'),

  adicionar(...textos) {
    textos.forEach((texto) => todo.entrada().type(`${texto}{enter}`));
    return todo;
  },

  /** O item que contém o texto dado. */
  item: (texto) => cy.contains('[data-testid="todo-item"]', texto),

  concluir(texto) {
    todo.item(texto).find('[data-testid="todo-item-toggle"]').check();
    return todo;
  },

  desconcluir(texto) {
    todo.item(texto).find('[data-testid="todo-item-toggle"]').uncheck();
    return todo;
  },

  remover(texto) {
    // O botão de remover só aparece quando o mouse passa por cima do item, e o Cypress não
    // simula o "passar o mouse". Por isso o clique é forçado: o botão existe, só está escondido.
    todo.item(texto).find('[data-testid="todo-item-button"]').click({ force: true });
    return todo;
  },

  filtrar(nome) {
    cy.get('[data-testid="footer-navigation"]').contains("a", nome).click();
    return todo;
  },
};
