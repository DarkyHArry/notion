# Notion Clone

Aplicação web para criar e editar páginas em blocos, com suporte a páginas públicas, contas de usuário e imagens.

## Componentes

- `frontend/`: Next.js e React.
- `backend/`: API REST em Express.
- O backend salva usuários e páginas localmente em JSON. Por padrão, o arquivo é `backend/data/database.json`; ele é criado automaticamente e não deve ser enviado ao Git.

## Executar localmente

Requisitos: Node.js 18 ou superior e npm.

1. Configure e inicie o backend:

   ```sh
   cp backend/.env.example backend/.env
   # Edite JWT_KEY com um segredo local.
   cd backend
   npm ci
   npm start
   ```

   A API fica em `http://localhost:8080`. Para salvar os dados em outro local, altere `JSON_DB_PATH` no `backend/.env`. O backend cria o arquivo e suas pastas quando inicia.

2. Em outro terminal, configure e inicie o frontend:

   ```sh
   cd frontend
   npm ci
   ```

   Crie `frontend/.env.local` com:

   ```env
   NEXT_PUBLIC_API=http://localhost:8080
   ```

   Depois inicie a aplicação:

   ```sh
   npm run dev
   ```

   Abra `http://localhost:3000`.

Sem configuração SMTP, os e-mails de ativação e redefinição de senha aparecem no terminal do backend para uso local. Para envio real, configure `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD` e `MAIL_SENDER` no `backend/.env`.

## Testes

Execute a partir da raiz do repositório. Os testes usam arquivos JSON temporários e não precisam de MongoDB, SMTP ou credenciais externas.

```sh
npm ci --prefix backend
npm run test:unit --prefix backend
npm run test:integration --prefix backend
npm run test:e2e --prefix backend
npm run test:ci --prefix backend
```

- `test:unit`: regras de acesso, validação dos modelos, autenticação e persistência JSON.
- `test:integration`: códigos HTTP, validação, cadastro e operações de páginas pela API.
- `test:e2e`: jornada de cadastro, ativação, login e criação, leitura, atualização e remoção de página.
- `test:ci`: executa as três categorias em sequência; o Jest exibe o resumo e a duração no terminal.

O GitHub Actions repete as categorias de teste em pushes e pull requests para `main` e `master`, e bloqueia a etapa se qualquer comando falhar.

## Dados locais

O banco é um documento JSON com as coleções `users` e `pages`. Cada gravação é serializada e substitui o arquivo por renomeação atômica para evitar arquivos parcialmente escritos. Faça backup de `backend/data/database.json` para preservar os dados. Para recomeçar, pare o backend e remova esse arquivo.

## Plano de execução

Consulte [PLANO.md](./PLANO.md) para o plano e os critérios de conclusão do trabalho.
