# Interface Notion Local

Frontend Next.js/React, com CSS Modules e Sass. A interface é em português e inclui página inicial, lista de páginas, formulários de conta e editor por blocos. A tipografia combina Figtree Variable com Source Serif 4, ambas fontes abertas hospedadas localmente no build.

## Desenvolvimento

Use Node.js 20.9 ou superior. Na raiz do repositório:

```sh
npm ci --prefix frontend
npm run dev --prefix frontend
```

A interface inicia em `http://localhost:3000` e usa a API em `http://localhost:8080`. Se a API estiver em outro endereço, defina `NEXT_PUBLIC_API` em `frontend/.env.local` antes de iniciar.

Para gerar e servir a versão de produção:

```sh
npm run build --prefix frontend
npm start --prefix frontend
```

## Editor

Uma página é uma lista ordenada de blocos com tipo, conteúdo HTML e, quando aplicável, endereço de imagem. O editor salva as alterações pela API, que persiste os dados no arquivo JSON local. O reordenamento usa `@hello-pangea/dnd`; o HTML de prévia passa por sanitização antes da renderização.
