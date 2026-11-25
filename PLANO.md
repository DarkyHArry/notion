# Plano de atualização

## Objetivo

Atualizar o clone de seis anos com dependências mantidas, uma interface responsiva inspirada na apresentação do Notion oficial e no uso editorial de tipografia da Anthropic, preservando o backend local com persistência em JSON.

## Etapas e critérios de conclusão

1. **Revisar a proposta e a estrutura** — mapear páginas, API, armazenamento local e critérios de qualidade.
2. **Manter a persistência JSON** — confirmar que usuários e páginas continuam no arquivo local e que os testes usam dados isolados.
3. **Atualizar dependências e interface** — usar versões recentes compatíveis, atualizar formulários e editor e conferir layout responsivo.
4. **Executar as verificações** — reinstalar dependências, rodar as suítes unitária, integração e ponta a ponta, compilar o frontend e revisar auditorias.
5. **Abrir o projeto localmente** — iniciar API e frontend com dados de demonstração isolados e conferir os fluxos no navegador.
6. **Publicar após aprovação dos testes** — revisar os arquivos que serão enviados, criar o commit e enviá-lo ao repositório privado `DarkyHArry/notion` somente quando as verificações estiverem aprovadas.

## Estado desta execução

- [x] Persistência JSON local e isolamento nos testes presentes no projeto.
- [x] Dependências do frontend e backend atualizadas.
- [x] Nova apresentação para início, editor, lista de páginas e conta.
- [x] Documentação atualizada para os requisitos atuais.
- [x] Testes do backend (17) e build de produção do frontend aprovados após as alterações finais.
- [x] Fluxo de criação e edição conferido no navegador; título validado na API JSON local.

O envio ao repositório privado `DarkyHArry/notion` ocorre após a revisão final dos arquivos do commit.
As auditorias de produção não encontraram vulnerabilidades. A auditoria completa do backend ainda aponta 19 alertas moderados em ferramentas de desenvolvimento/teste.

As fontes usadas na interface são Figtree Variable e Source Serif 4, distribuídas localmente e com licenças abertas. Elas oferecem um contraste entre sans-serif de interface e serif editorial semelhante à direção tipográfica de referência, sem incorporar fontes proprietárias.
