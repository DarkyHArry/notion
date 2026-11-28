# Notion Local

Editor de páginas em blocos com cadastro, login e foto de perfil. Usa Next.js/React no frontend e Express no backend, com armazenamento em JSON local. Não precisa de banco de dados externo.

## Requisitos

- Node.js 22 ou superior, com npm.
- Git e PowerShell para a instalação no Windows.

## Instalar e executar no Windows

No PowerShell:

```powershell
git clone https://github.com/DarkyHArry/notion.git
cd notion
powershell -ExecutionPolicy Bypass -File .\setup.ps1
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Execute o `setup.ps1` na primeira instalação ou após mudanças nas dependências. Ele instala o necessário, cria a configuração local e executa os testes. Para iniciar nas próximas vezes, use apenas `start.ps1`.

- Interface: [localhost:3000](http://localhost:3000).
- API: [localhost:8080](http://localhost:8080).
- Aguarde o frontend indicar `Ready`. Use **Ctrl+C** para encerrar os servidores.
- Os logs aparecem no terminal e ficam em `logs/`.

## Configuração e dados

A configuração fica em `backend/.env`, criado a partir de `backend/.env.example`. Os dados ficam, por padrão, em `backend/data/database.json`; faça backup desse arquivo para preservá-los.

Mantenha a chave `JWT_KEY` entre reinicializações para preservar as sessões. Sem SMTP configurado, os links de ativação e recuperação de senha aparecem no terminal do backend.

## Testes

Com os servidores encerrados, execute:

```powershell
powershell -ExecutionPolicy Bypass -File .\test.ps1
```

Verifica backend, frontend, navegador, build e inicialização no Windows. O resultado fica em `test-results/README.md`, separado em **o que passou**, **o que falhou** e **erros de token/API**, com logs na mesma pasta.

## Estrutura

- `frontend/`: interface e editor.
- `backend/`: API, autenticação e armazenamento local.

Antes de abrir um pull request, execute os testes e não inclua arquivos `.env`, dados locais ou logs no commit.
