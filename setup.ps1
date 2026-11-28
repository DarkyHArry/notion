$ErrorActionPreference = "Stop"

# Acessa a raiz do projeto
Set-Location $PSScriptRoot

Write-Host "Preparando o ambiente..." -ForegroundColor Cyan

# Verifica se o Node.js esta instalado
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {

    Write-Host "Instalando Node.js LTS..." -ForegroundColor Yellow

    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        throw "Winget indisponivel. Instale o Node.js LTS manualmente."
    }

    winget install --id OpenJS.NodeJS.LTS --exact

    if ($LASTEXITCODE -ne 0) {
        throw "Falha na instalacao do Node.js."
    }

    Write-Host "Reabra o terminal e execute o setup novamente."
    exit
}

# Verifica a versao do Node.js
$versao = [version]((node --version).TrimStart("v"))

if ($versao -lt [version]"22.0.0") {
    throw "Atualize o Node.js para a versao 22 ou superior."
}

# Verifica se o npm esta disponivel
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw "npm nao encontrado."
}

node --version
npm.cmd --version

# Configura as variaveis de ambiente
if (-not (Test-Path "backend/.env")) {

    $config = Get-Content "backend/.env.example" -Raw

    # Gera uma chave JWT aleatoria
    $chave = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

    $config = $config.Replace(
        "replace-with-a-local-secret",
        $chave
    )

    Set-Content "backend/.env" $config -Encoding ASCII

    Write-Host "Arquivo .env criado!" -ForegroundColor Green
}

# Instala as dependencias do backend
Write-Host "Instalando backend..." -ForegroundColor Cyan

npm.cmd ci --prefix backend

if ($LASTEXITCODE -ne 0) {
    throw "Falha na instalacao do backend."
}

# Instala as dependencias do frontend
Write-Host "Instalando frontend..." -ForegroundColor Cyan

npm.cmd ci --prefix frontend

if ($LASTEXITCODE -ne 0) {
    throw "Falha na instalacao do frontend."
}

# Instala o navegador usado pelas regressoes
& (Join-Path $PSScriptRoot "frontend/node_modules/.bin/playwright.cmd") install chromium
if ($LASTEXITCODE -ne 0) { throw "Falha ao instalar Chromium de testes." }

# Build e testes com relatorio organizado
& (Join-Path $PSScriptRoot "test.ps1")
if ($LASTEXITCODE -ne 0) { throw "Verificacoes falharam. Consulte test-results/README.md." }
Write-Host "Ambiente preparado. Execute .\start.ps1" -ForegroundColor Green
