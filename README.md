# Testes E2E e de API com Cypress

[![Testes Cypress](https://github.com/EsterNevess/qa-cypress-e2e/actions/workflows/ci.yml/badge.svg)](https://github.com/EsterNevess/qa-cypress-e2e/actions/workflows/ci.yml)
[![Relatório Allure](https://img.shields.io/badge/Relat%C3%B3rio-Allure-FF5722?logo=qase&logoColor=white)](https://esternevess.github.io/qa-cypress-e2e/)

Suíte de **38 testes automatizados** com **Cypress 16**: testes de tela (E2E) e de API, sobre o
[TodoMVC](https://todomvc.com/examples/react/dist/) e o [ServeRest](https://serverest.dev).

Os outros projetos do meu portfólio usam Playwright, Selenium e pytest. Este existe para mostrar
o que o Cypress faz de próprio, e por isso os testes usam os recursos que o distinguem:
`cy.intercept` (simular o servidor), `cy.session` (guardar o login), comandos customizados,
fixtures e `cy.request` (API sem navegador).

| | |
|---|---|
| Testes | 38: 11 TodoMVC, 10 ServeRest pela tela, 17 de API |
| Tempo de execução | ~48 s dentro do Cypress, ~1 min 10 s contando a inicialização, na minha máquina |
| Stack | Cypress 16 · JavaScript · allure-cypress · GitHub Actions |
| Alvos | https://todomvc.com/examples/react/dist/ · https://front.serverest.dev · https://serverest.dev |

## O que está coberto

| Arquivo | Testes | O que verifica |
|---|---|---|
| `cypress/e2e/todomvc/lista.cy.js` | 11 | adicionar, ordem, texto aparado, tarefa vazia, concluir e reativar, filtros, remover, "Clear completed", marcar todas |
| `cypress/e2e/serverest/login.cy.js` | 7 | login de cliente e de administrador, senha errada (401), campos vazios, erro 500 simulado, cadastro pela tela e e-mail repetido |
| `cypress/e2e/serverest/loja.cy.js` | 3 | visitante sem login, lista de produtos por fixture, pesquisar produto e colocá-lo na lista de compras |
| `cypress/e2e/api/usuarios.cy.js` | 8 | cadastro, e-mail repetido, campo faltando, e-mail inválido, busca, listagem por filtro, edição, exclusão |
| `cypress/e2e/api/login.cy.js` | 4 | login válido, senha errada, e-mail inexistente (mesma mensagem, para não revelar quem tem conta), corpo vazio |
| `cypress/e2e/api/produtos.cy.js` | 5 | sem token (401), cliente comum (403), administrador cadastra, nome repetido, exclusão |

Em vários testes de tela, o Cypress confere **os dois lados**: o que a tela mostrou e o código que a
API respondeu (`cy.wait("@login").its("response.statusCode")`).

## Decisões de projeto

- **Dados pela API, tela só no que se testa.** Usuários e produtos são criados e apagados por
  `cy.request`, que é rápido. O teste de tela gasta tempo só no comportamento da tela.
- **`cy.session`.** O login pela tela é feito uma vez e restaurado nos testes seguintes
  (`cypress/support/commands.js`), em vez de repetido em cada um.
- **`cy.intercept` com fixture.** A loja do ServeRest é pública e tem centenas de produtos de
  outras pessoas, então não dá para contar produtos nela. A fixture entrega 2 produtos conhecidos, e
  a contagem passa a ser exata. O erro 500 também é simulado, porque o servidor de verdade não
  falha quando a gente quer.
- **Sem retentativas.** `retries` está em 0 de propósito: um teste que só passa na segunda vez é
  instável, e esconder isso não ajuda. Se falhar, o relatório mostra.
- **Senha fora do relatório.** Nos testes de login, `type(senha, { log: false })`.
- **Cypress 16:** o `Cypress.env()` foi removido nesta versão. Os endereços ficam em `expose` na
  configuração e são lidos com `Cypress.expose()`.
- **Page Object leve.** Só o TodoMVC tem (`cypress/support/pages/todomvc.js`). Nos testes do
  ServeRest, os comandos customizados fazem esse papel.

## Evidência de falha

Quando um teste falha, o Cypress tira o print da tela e o `allure-cypress` o anexa ao teste no
relatório. Verifiquei esse caminho provocando uma falha de propósito e conferindo o print nos
resultados do Allure. O apagamento dos dados criados roda mesmo em teste que falha, no
`afterEach` / `after`.

## O que não está coberto, e por quê

| Caso | Motivo |
|---|---|
| Persistência do TodoMVC ao recarregar | Não existe: o app não grava nada no `localStorage`. Conferi isso antes de escrever o teste. |
| Editar tarefa por duplo clique | Não entrou. Eu não investiguei o comportamento do campo de edição, e preferi deixar de fora a escrever um teste de palpite. |
| Remover tarefa com o mouse de verdade | O botão só aparece ao passar o mouse, e o Cypress não simula isso. O clique é forçado (`{ force: true }`): ele prova que o botão funciona, não que a tela o mostra no hover. |
| Contagem de produtos na loja real | É um serviço compartilhado; os produtos mudam o tempo todo. Só a resposta simulada (fixture) tem contagem exata. |
| Outros navegadores | Rodei só no **Chrome** (o do próprio runner no CI). O Electron e o Firefox não foram testados. |

Dois pontos de atenção:

- **Os alvos são serviços públicos de terceiros.** Se o ServeRest ou o TodoMVC ficarem fora do ar,
  os testes falham por isso. E, por ser compartilhado, o ServeRest pode ter dados de outras pessoas.
- **Dados residuais.** Cada teste apaga o que criou, mas, se um teste quebrar **no meio** (antes da
  limpeza), pode sobrar um usuário. Isso aconteceu uma vez durante o desenvolvimento e eu apaguei o
  resto à mão.
- **Observação sobre o alvo:** a API do ServeRest devolve a **senha em texto puro** na busca de
  usuário. É uma aplicação de demonstração, mas num sistema real isso seria uma falha séria.

## Como rodar

```bash
npm ci                 # instala as dependências (e o programa do Cypress, algumas centenas de MB)
npm test               # roda tudo em modo headless, no Chrome, e gera os dados do Allure
npm run cy:open        # abre a interface visual do Cypress, para ver os testes rodando
npx cypress run --browser chrome --spec "cypress/e2e/api/*.cy.js"   # só os testes de API
```

Precisa do **Node 20 ou mais novo** e do **Google Chrome** instalado. Os dados do Allure saem em
`allure-results/`; para ver o relatório localmente: `allure serve allure-results`.

## Estrutura

```
cypress/e2e/          testes: todomvc/, serverest/ (tela) e api/
cypress/fixtures/     respostas simuladas (produtos.json)
cypress/support/      comandos customizados e Page Object do TodoMVC
cypress.config.js     endereços, relatório Allure e opções
.github/workflows/    execução automática a cada push, com relatório Allure
```

## Integração contínua

A cada push o GitHub Actions instala as dependências, roda `npm test` em `ubuntu-24.04` com o Chrome
do runner, gera o relatório Allure com o histórico das execuções anteriores e o publica no GitHub
Pages. O resultado real dos testes volta para o job: se um teste falha, o selo do README fica
vermelho, mesmo com o relatório publicado.
