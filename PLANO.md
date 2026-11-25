# Plano do trabalho

Objetivo: atender à proposta de Qualidade de Software, Testes e Integração Contínua e manter o backend local, usando arquivo JSON como solicitado pelo professor.

## Etapas e critérios de conclusão

1. **Ler a proposta e mapear o projeto** — identificar fluxos críticos e os testes exigidos.
2. **Implementar o armazenamento local JSON** — persistir usuários e páginas sem serviço de banco externo, com inicialização automática, validação do arquivo, escrita atômica e isolamento de dados nos testes.
3. **Manter a API e cobrir regras unitárias** — verificar autenticação, validação e regras de acesso.
4. **Cobrir integração e jornada completa** — exercitar sucesso, erros, códigos HTTP, persistência e o fluxo cadastro/login/criação/leitura/atualização/remoção.
5. **Automatizar no GitHub Actions** — instalar dependências e executar as três categorias de teste em pushes e pull requests para `main` e `master`.
6. **Documentar e publicar** — documentar instalação e comandos reproduzíveis, executar a suíte completa, e só então publicar no repositório privado `DarkyHArry/notion`.

## Estado

- [x] Requisitos do PDF revisados.
- [x] Backend alterado para persistência JSON local.
- [x] Testes unitários e de integração executados após a mudança de armazenamento.
- [x] Reexecutar a suíte completa após as alterações finais.
- [x] Publicar os arquivos testados no repositório privado.
- [x] Confirmar que o GitHub Actions passou no commit publicado.

O commit principal publicado é `dc7a87cc5d8a70e2dd13502feb94c36ad7f67e74`; o workflow `Quality checks` passou. O arquivo de dados local e as credenciais ficam fora do Git.
