$ErrorActionPreference = "Stop"

# Acessa a raiz do projeto
Set-Location $PSScriptRoot

# Verifica se o ambiente foi preparado
if (
    -not (Test-Path "backend/node_modules") -or
    -not (Test-Path "frontend/node_modules") -or
    -not (Test-Path "backend/.env")
) {
    throw "Execute o setup.ps1 primeiro."
}

# Define os caminhos do projeto
$backend = Join-Path $PSScriptRoot "backend"
$frontend = Join-Path $PSScriptRoot "frontend"

# Inicia o backend em outro terminal
Start-Process powershell.exe `
    -WorkingDirectory $backend `
    -ArgumentList "-NoExit", "-Command", "npm.cmd start"

# Inicia o frontend em outro terminal
Start-Process powershell.exe `
    -WorkingDirectory $frontend `
    -ArgumentList "-NoExit", "-Command", "npx.cmd --no-install next dev -p 3000"

Write-Host "Aguarde a inicializacao dos servidores." -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000"
Write-Host "Backend: http://localhost:8080"