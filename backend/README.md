# Backend do Notion Clone

API Express com persistência local em JSON. A execução padrão cria `backend/data/database.json`; defina `JSON_DB_PATH` para escolher outro arquivo.

## Executar

```sh
cp .env.example .env
# Edite JWT_KEY e, se necessário, JSON_DB_PATH.
npm ci
npm start
```

A API fica em `http://localhost:8080`. Sem SMTP configurado, e-mails aparecem no terminal para desenvolvimento local.

## Testes

```sh
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:ci
```

### Endpoints

#### /users

- POST */users/signup* 
- POST */users/login* 
- POST */users/logout* 
- GET */users/account* 
- POST */users/resetToken* 
- POST */users/resetPassword* 
- POST */users/activate* 

#### /pages

- GET */pages*
- GET */pages/:pageId*
- POST */pages*
- PUT */pages/:pageId*
- DELETE */pages/:pageId*
- POST */images*
- DELETE */images/:imageName*

Os testes usam um arquivo JSON temporário isolado e não precisam de banco externo.
