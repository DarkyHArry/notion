# Notion Local

Aplicação para escrever e organizar páginas em blocos. O frontend usa Next.js e React; a API Express mantém páginas e usuários em um arquivo JSON local, sem banco de dados externo.

## Requisitos

- Node.js 20.9 ou superior e npm.
- Portas locais 3000 (frontend) e 8080 (API).

## Executar

No primeiro terminal, configure e inicie a API:

```sh
cp backend/.env.example backend/.env
# Defina JWT_KEY para um segredo local em backend/.env.
npm ci --prefix backend
npm start --prefix backend
```

A API estará em `http://localhost:8080`. Por padrão, os dados são criados em `backend/data/database.json`; use `JSON_DB_PATH` para escolher outro caminho. O arquivo de dados é local e ignorado pelo Git.

No segundo terminal, instale e inicie a interface:

```sh
npm ci --prefix frontend
npm run dev --prefix frontend
```

Abra `http://localhost:3000`. O endereço padrão da API é `http://localhost:8080`; altere `NEXT_PUBLIC_API` em `frontend/.env.local` se necessário. Sem SMTP, mensagens de ativação e redefinição de senha são exibidas no terminal da API.

## Testes e verificações

Execute uma categoria por vez:

```sh
npm run test:unit --prefix backend
npm run test:integration --prefix backend
npm run test:e2e --prefix backend
```

O teste ponta a ponta percorre cadastro, ativação, login e criação, leitura, edição e exclusão de uma página pelos endpoints HTTP, usando persistência JSON isolada em arquivo temporário.

Para executar todas as categorias em sequência e compilar o frontend:

```sh
npm run test:ci --prefix backend
npm run build --prefix frontend
```

O Jest informa no terminal a quantidade de suítes e testes aprovados ou falhos, além do tempo de execução. Os scripts retornam código diferente de zero em caso de falha. O GitHub Actions executa build e testes unitários, de integração e ponta a ponta em cada push ou pull request para `main` e `master`; uma falha encerra o workflow como falho.

## Estrutura

- `frontend/`: interface responsiva e editor de páginas.
- `backend/`: API REST, autenticação e persistência JSON local.
- `PLANO.md`: plano e estado da atualização.

Faça cópia de segurança do arquivo definido em `JSON_DB_PATH` para preservar seus dados.
