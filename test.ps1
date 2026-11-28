$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
Set-Location $PSScriptRoot
$resultDir = Join-Path $PSScriptRoot 'test-results'
New-Item -ItemType Directory -Force -Path $resultDir | Out-Null
$steps = @(
    @{ Name = 'Backend (unidade, integracao e jornada API)'; Args = @('test', '--prefix', 'backend', '--', '--json', "--outputFile=$resultDir/backend.json"); Log = 'backend.log' },
    @{ Name = 'Frontend (regressoes)'; Args = @('test', '--prefix', 'frontend'); Log = 'frontend.log' },
    @{ Name = 'Navegador (login, criacao, foto e logout)'; Args = @('run', 'test:browser', '--prefix', 'frontend'); Log = 'browser.log' },
    @{ Name = 'Frontend (build)'; Args = @('run', 'build', '--prefix', 'frontend'); Log = 'build.log' },
    @{ Name = 'Windows (start e encerramento dos servidores)'; Command = 'powershell.exe'; Args = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $PSScriptRoot 'start.ps1'), '-SmokeTest'); Log = 'start.log' }
)
$passed = @(); $failed = @(); $diagnostics = @()
foreach ($step in $steps) {
    Write-Host "[TESTE] $($step.Name)" -ForegroundColor Cyan
    $log = Join-Path $resultDir $step.Log
    # Jest tambem escreve resultados normais em stderr; usar o exit code.
    $oldPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $command = if ($step.Command) { $step.Command } else { 'npm.cmd' }
    & $command @($step.Args) *> $log
    $code = $LASTEXITCODE
    $ErrorActionPreference = $oldPreference
    if ($code -eq 0) {
        $passed += "- $($step.Name)"
        Write-Host "[PASSOU] $($step.Name)" -ForegroundColor Green
    } else {
        $failed += "- $($step.Name) (codigo $code; $($step.Log))"
        Write-Host "[FALHOU] $($step.Name): $log" -ForegroundColor Red
    }
    $matches = @(Select-String -LiteralPath $log -Pattern '^FAIL|Error:|JsonWebTokenError|TokenExpiredError|ECONNREFUSED' | Select-Object -First 15)
    foreach ($match in $matches) { $diagnostics += "- $($step.Log): $($match.Line.Trim())" }
}
if (-not $passed.Count) { $passed = @('- Nenhuma etapa passou.') }
if (-not $failed.Count) { $failed = @('- Nenhuma falha.') }
if (-not $diagnostics.Count) { $diagnostics = @('- Nenhum erro inesperado de token, API ou build detectado nos logs.') }
$report = @('# Resultado dos testes', '', "Data: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')", '', '## 1. O que passou') + $passed + @('', '## 2. O que falhou') + $failed + @('', '## 3. Token, API e outros erros') + $diagnostics + @('', 'Historico: karol corrige a expiracao do token de recuperacao (172c7f0).', 'Tokens invalidos/expirados e respostas 401/404 sao cenarios esperados quando as assercoes passam.', 'Jornada API nao substitui verificacao visual em navegador. Logs completos nesta pasta.')
$report | Set-Content (Join-Path $resultDir 'README.md') -Encoding UTF8
Write-Host "[RELATORIO] $resultDir/README.md" -ForegroundColor Cyan
if ($failed[0] -ne '- Nenhuma falha.') { exit 1 }
