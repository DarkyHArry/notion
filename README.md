
# Notion Local

![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express-404D59?logo=express&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33)
![Quality checks](https://github.com/DarkyHArry/notion/actions/workflows/quality.yml/badge.svg)

## Sobre o projeto

O Notion Local é uma aplicação web inspirada no Notion, desenvolvida para criação, edição e organização de páginas em blocos.

A aplicação utiliza armazenamento local em JSON, sem necessidade de um banco de dados externo. O projeto também contempla práticas de Qualidade e Testes de Software, com testes automatizados e integração contínua.

## Funcionalidades

- Cadastro, ativação de conta e login.
- Recuperação e redefinição de senha.
- Criação, edição e exclusão de páginas.
- Editor de conteúdo em blocos.
- Páginas públicas e privadas.
- Gerenciamento de perfil e foto.
- Controle de autenticação e acesso.
- Persistência local dos dados.

## Tecnologias utilizadas

| Categoria | Tecnologias |
|---|---|
| Frontend | Next.js, React e Sass |
| Backend | Node.js e Express |
| Armazenamento | JSON |
| Autenticação | JWT e bcryptjs |
| Testes | Jest, Supertest, Node Test Runner e Playwright |
| Integração contínua | GitHub Actions |
| Versionamento | Git e GitHub |

## Estrutura do projeto

```text
notion/
├── .github/workflows/
├── backend/
│   ├── controllers/
│   ├── emails/
│   ├── jobs/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── e2e/
│   └── utils/
├── frontend/
│   ├── tests/
│   │   └── browser/
│   └── utils/
├── setup.ps1
├── start.ps1
├── test.ps1
└── README.md
```

## Instalação e execução

### Pré-requisitos

- Node.js 22 ou superior (recomendado: Node.js 24).
- npm.
- Git.
- PowerShell para execução dos scripts no Windows.

### Windows

Clone o repositório:

```powershell
git clone https://github.com/DarkyHArry/notion.git
cd notion
```

Prepare o ambiente:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

Inicie a aplicação:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

O script inicia o frontend e o backend automaticamente.

| Serviço | Endereço |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8080 |

O `setup.ps1` deve ser executado na primeira instalação ou após alterações nas dependências. Nas próximas inicializações, utilize apenas o `start.ps1`.

Para encerrar os servidores, pressione `Ctrl + C`.

### GitHub Codespaces

Instale as dependências:

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

Copie o arquivo `backend/.env.example` para `backend/.env` e configure uma chave própria para `JWT_KEY`.

Em terminais separados, execute:

```bash
npm start --prefix backend
```

```bash
npm run dev --prefix frontend
```

Abra a porta 3000 na aba **Ports** do Codespaces.

### Configuração e armazenamento

As configurações ficam em `backend/.env` e os dados são armazenados, por padrão, em `backend/data/database.json`.

Mantenha a chave `JWT_KEY` entre reinicializações para preservar as sessões.

Sem configuração SMTP, os links de ativação e recuperação de senha são disponibilizados no terminal do backend.

## Testes automatizados

O projeto possui testes unitários, de integração, end-to-end e de regressão, abrangendo o backend e o frontend.

### Executar todos os testes no Windows

Com os servidores encerrados, execute:

```powershell
powershell -ExecutionPolicy Bypass -File .\test.ps1
```

### Testes do backend

Execute os comandos na raiz do projeto.

| Categoria | Comando |
|---|---|
| Unitários | `npm run test:unit --prefix backend` |
| Integração | `npm run test:integration --prefix backend` |
| End-to-end | `npm run test:e2e --prefix backend` |
| Todos os testes | `npm test --prefix backend` |

### Testes do frontend

| Categoria | Comando |
|---|---|
| Unitários | `npm test --prefix frontend` |
| Navegador | `npm run test:browser --prefix frontend` |
| Build | `npm run build --prefix frontend` |

Antes da primeira execução dos testes de navegador, instale o Chromium:

```bash
cd frontend
npx playwright install chromium
cd ..
```

Os testes com Playwright utilizam servidores e armazenamento separados do ambiente normal da aplicação.

## Cobertura de código

### Backend

```bash
npm test --prefix backend -- --coverage
```

Para gerar a cobertura por categoria:

```bash
npm run test:unit --prefix backend -- --coverage
npm run test:integration --prefix backend -- --coverage
npm run test:e2e --prefix backend -- --coverage
```

O relatório HTML fica disponível em:

`backend/coverage/lcov-report/index.html`

Cada execução substitui o relatório anterior.

### Frontend

```bash
npm run test:coverage --prefix frontend
```

A cobertura do frontend corresponde aos módulos utilitários carregados pelos testes.

## Teste de regressão

Durante os testes de integração, foi identificada uma falha que permitia a redefinição de senha utilizando um token expirado.

Após a correção, o teste verifica se o sistema rejeita o token expirado com o status HTTP 422 e mantém a senha original válida.

- [Identificação da falha](https://github.com/DarkyHArry/notion/commit/94fb10f)
- [Correção da falha](https://github.com/DarkyHArry/notion/commit/172c7f0)

Para executar o teste isoladamente:

```bash
npm test --prefix backend -- tests/integration/users.integration.test.js -t "Deve impedir a redefinição de senha com token expirado"
```

## Integração contínua (CI)

O GitHub Actions executa automaticamente as verificações a cada push ou pull request nas branches `main` e `master`.

O workflow inclui:

- Instalação das dependências.
- Execução dos testes do backend e frontend.
- Geração dos relatórios de cobertura.
- Build do frontend.
- Testes de navegador com Playwright.

Os relatórios são disponibilizados como artefatos:

- `backend-coverage`
- `frontend-coverage`
- `playwright-results`

Acompanhe as execuções e acesse os relatórios na aba [GitHub Actions](https://github.com/DarkyHArry/notion/actions).

## Boas práticas

- Execute os testes antes de abrir um pull request.
- Não versione arquivos `.env`, dados locais ou logs.
- Mantenha os testes atualizados após alterações nas funcionalidades.
