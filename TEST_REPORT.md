# Relatório de validação — 28/11/2026

Base comparada: `main` em `8430baf` e `karol` em `0c00eab`. A `main` é ancestral da `karol`; as alterações Windows e a correção do token de recuperação foram preservadas. O trabalho está em `fix/auth-windows-profile`, sem merge automático em `main` ou alteração na branch `karol`.

## 1. O que passou

| Verificação | Resultado |
| --- | --- |
| Backend: unidade, integração e jornada da API | 29 testes; 0 falhas |
| Frontend: cookies, validação de sessão e criação de página | 2 testes; 0 falhas |
| Chromium: jornada de conta e cookie inválido | 2 testes; 0 falhas |
| Build de produção do Next.js | Passou |
| PowerShell: sintaxe de setup.ps1, start.ps1 e test.ps1 | Passou |
| Windows PowerShell: start.ps1 -SmokeTest | Frontend HTTP 200; API HTTP 401 sem sessão; processos encerrados |
| Saída UTF-8 e identificação BACKEND/FRONTEND | Verificadas no log da inicialização |
| git diff --check | Sem erros de whitespace |

A jornada no navegador cobre: tentativa de login sem cadastro (404 esperado), cadastro posterior, falha de rede na criação seguida de nova tentativa, editor aberto em um clique com página privada, bloco com identificador, foto salva e persistente após recarregar, logout com remoção do cookie e novo login. Também verifica que um cookie inválido não bloqueia login, cadastro ou logout. As telas inicial e de conta foram renderizadas e inspecionadas.

## 2. O que falhou

Nenhuma falha permanece na validação final.

Na primeira execução, o teste não localizou a foto no cabeçalho porque a imagem tinha texto alternativo vazio. O texto foi corrigido e o teste passou. O navegador também revelou o erro do editor descrito abaixo, corrigido antes da validação final.

## 3. Token, API e outros erros

| Erro encontrado | Causa e correção | Verificação |
| --- | --- | --- |
| Token de recuperação expirado ainda aceito | A main comparava a expiração com uma hora atrás. Preservada a correção da karol para comparar com Date.now(). | Testes de integração existentes passaram. |
| Sessão desaparecia em navegação interna | O cliente tentava detectar um cookie HttpOnly que só o servidor pode ler. Agora preserva o estado durante a navegação. | Criação e navegação mantendo a conta conectada. |
| Cookie inválido bloqueava login/cadastro | A presença do cookie era tratada como autenticação válida. Agora essas telas consultam a API antes de redirecionar. | Cenário de cookie inválido no Chromium e testes do utilitário. |
| Criar página voltava para o início | O botão era um link para a home. Agora faz a requisição e abre o editor diretamente. | Uma única ação abre /p/ID. |
| Invariant failed: Draggable requires a draggableId | O armazenamento JSON não gerava IDs dos blocos novos. O modelo agora gera e preserva IDs; a API devolve os IDs salvos. | Teste do modelo e editor no Chromium, sem esse erro no console. |
| Token inválido/expirado criava página pública por acidente | A API ignorava o token inválido e tratava a criação como anônima. Agora retorna 401 antes de criar. | Integração com token inválido e JWT expirado. |
| Logout com sessão inválida falhava | Agora limpar o cookie é permitido mesmo sem sessão válida. | Integração e navegador. |
| Caracteres corrompidos no PowerShell | Logs UTF-8 eram lidos com codificação padrão do Windows. Leitura e saída configuradas como UTF-8. | Nova inicialização no Windows PowerShell passou. |

Respostas 401/404 nos cenários acima são resultados esperados. A falha de rede simulada também é intencional. Não foi observado erro inesperado de token ou API na execução final. Mensagens informativas de cor do runner e de scroll suave do Next.js não impediram os testes ou o build.

Os testes usam banco isolado e não validam credenciais SMTP reais nem serviços externos. O smoke test verifica a inicialização e o encerramento programático; Ctrl+C continua sendo o comando de encerramento na execução interativa.

Para repetir: execute `test.ps1` após `setup.ps1`. O relatório atualizado e os logs completos ficam em `test-results/` (fora do Git). O relatório registra todas as etapas, inclusive falhas, e o processo retorna código 1 quando alguma etapa falha.

---

# Atualização visual — 28/11/2026

## 1. O que passou

- Build de produção do frontend.
- Duas jornadas existentes no Chromium: conta/criação/foto/logout e cookie inválido.
- Inspeção visual em desktop e celular (390 px), sem rolagem horizontal.
- Fontes Lora e Inter carregadas localmente; títulos e textos com as famílias esperadas.
- Círculo orbit e sua animação removidos.

## 2. O que falhou

Nenhuma falha na validação final.

## 3. Token, API e outros erros

Nenhum erro inesperado de token ou API. Avisos informativos de cor do runner e scroll suave do Next.js não impediram os testes. Backend e autenticação não foram alterados nesta atualização.

## Referência tipográfica

O CSS do site oficial da Anthropic usa famílias próprias Anthropic Serif e Anthropic Sans. Foram aplicadas alternativas abertas: Lora nos títulos, com itálico real, e Inter nos textos e controles. A composição editorial foi usada como referência; imagens, símbolos e arquivos de fontes da Claude/Anthropic não foram incorporados.

Fontes da pesquisa: https://www.anthropic.com/, https://github.com/google/fonts/tree/main/ofl/lora e https://github.com/google/fonts/tree/main/ofl/inter.

## Correção de cadastro no Codespaces — 2026-11-28

### 1. O que passou
- Testes de utilitários do frontend: 2/2.
- Testes de navegador: 2/2, incluindo cadastro, login, sessão no servidor, criação de páginas, perfil e logout.
- Verificação adicional: as requisições de cadastro e demais operações usam `/api` na mesma origem do frontend.
- Build de produção do frontend concluído.
- Documentação de instalação no Codespaces adicionada ao README.

### 2. O que falhou
- Nenhuma falha nos testes finais. O ambiente Codespaces do usuário não foi acessado diretamente; a validação foi feita localmente com frontend e backend em portas separadas.

### 3. Token, API e outros erros
- Causa identificada: o frontend enviava requisições do navegador a `localhost:8080`. No Codespaces, esse endereço aponta para o computador do visitante, e não para o backend no ambiente remoto.
- Correção: proxy `/api` do Next.js para o endereço interno do backend. O navegador usa a origem do frontend, preservando cookies de sessão sem expor outra porta. A renderização no servidor usa o endereço interno diretamente.
- `API_URL` configura o backend; o antigo `NEXT_PUBLIC_API` ainda é aceito como fallback de configuração. Reiniciar o frontend após alterar variáveis.
- Cookies inválidos continuam cobertos pelos testes de login, cadastro e logout. Nenhum novo erro de token observado.
- Referência técnica: [Rewrites do Next.js](https://nextjs.org/docs/pages/api-reference/config/next-config-js/rewrites).
