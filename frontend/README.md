# Interface Notion Local

Frontend Next.js/React, com CSS Modules e Sass. A interface é em português e inclui página inicial, lista de páginas, formulários de conta e editor por blocos. A tipografia combina Figtree Variable com Source Serif 4, ambas fontes abertas hospedadas localmente no build.

## Desenvolvimento

Use Node.js 20.9 ou superior. Na raiz do repositório:

```sh
npm ci --prefix frontend
npm run dev --prefix frontend
```

A interface inicia em `http://localhost:3000` e encaminha `/api` ao backend em `http://127.0.0.1:8080`. Se o backend estiver em outro endereço, defina `API_URL` em `frontend/.env.local` antes de iniciar. O navegador usa sempre o endereço do frontend, inclusive no Codespaces.

Para gerar e servir a versão de produção:

```sh
npm run build --prefix frontend
npm start --prefix frontend
```

## Editor

Uma página é uma lista ordenada de blocos com tipo, conteúdo HTML e, quando aplicável, endereço de imagem. O editor salva as alterações pela API, que persiste os dados no arquivo JSON local. O reordenamento usa `@hello-pangea/dnd`; o HTML de prévia passa por sanitização antes da renderização.
