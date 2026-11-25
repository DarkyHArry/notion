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

# Verifica a compilacao do frontend
Write-Host "Verificando build..." -ForegroundColor Cyan

npm.cmd run build --prefix frontend

if ($LASTEXITCODE -ne 0) {
    throw "Falha no build do frontend."
}

# Executa os testes automatizados
Write-Host "Executando testes..." -ForegroundColor Cyan

npm.cmd run test:ci --prefix backend

if ($LASTEXITCODE -ne 0) {
    throw "Algum teste falhou."
}

Write-Host ""
Write-Host "Ambiente preparado com sucesso!" -ForegroundColor Green
Write-Host "Execute o arquivo start.ps1 para iniciar o sistema."