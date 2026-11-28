# Notion Local

Aplicação para escrever e organizar páginas em blocos. O frontend usa Next.js e React; a API Express mantém páginas e usuários em um arquivo JSON local, sem banco de dados externo.

## Instalação e execução no Windows

Use Node.js 22 ou superior. No PowerShell, dentro da pasta do repositório:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

O setup instala dependências com `npm ci`, cria `backend/.env` somente se ele ainda não existir, gera uma chave JWT local, instala o Chromium de testes e executa as verificações. Preserve o `.env`: alterar `JWT_KEY` invalida sessões anteriores. O bypass vale apenas para esse processo.

O `start.ps1` mostra os servidores no mesmo terminal com os prefixos `[BACKEND]` e `[FRONTEND]`, mantém logs separados em `logs/` e encerra ambos com Ctrl+C. Abra [localhost:3000](http://localhost:3000) quando aparecer `Ready`. A API usa a porta 8080; portas ocupadas geram erro antes da inicialização. Use `localhost` em ambos os serviços para que os cookies funcionem.

Para repetir a validação e gerar um relatório com **1. o que passou; 2. o que falhou; 3. erros de token, API e outros**:

```powershell
powershell -ExecutionPolicy Bypass -File .\test.ps1
```

Os resultados ficam em `test-results/README.md`, com logs completos e JSON do backend e do navegador. As etapas continuam após uma falha; o script retorna código 1 se alguma falhar. Os testes de navegador usam portas 3100/8181 e banco separado em `test-results/browser-db.json`; não usam os dados pessoais da aplicação. Encerre instâncias abertas antes dos testes: a última etapa verifica o `start.ps1` nas portas 3000/8080 e encerra os processos que ela iniciou.

### Comparação de branches

Esta correção parte de `karol` (`0c00eab`), que contém os scripts Windows, os testes de usuários e a correção de expiração do token de recuperação (`172c7f0`). A `main` estava em `8430baf`. Os cinco arquivos diferentes foram comparados antes das alterações; a correção do token e os testes existentes foram preservados. Revise o diff contra `main` antes do merge; não substitua seus arquivos de ambiente.

### Sessão e conta

“Criar página” abre o editor diretamente em um clique. Cookies inválidos não bloqueiam login/cadastro e não criam páginas públicas por acidente. A foto pode ser escolhida e salva em Minha conta; aparece também no menu superior. O link “Sair” fica visível na navegação da conta.

## Requisitos

- Node.js 22 ou superior e npm.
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
