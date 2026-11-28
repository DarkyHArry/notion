param([switch]$SmokeTest)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instale Node.js e execute .\setup.ps1.' }
if (-not (Test-Path 'backend/.env') -or -not (Test-Path 'frontend/node_modules/next/dist/bin/next')) { throw 'Execute .\setup.ps1 primeiro.' }
foreach ($port in @(8080, 3000)) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
    try { $listener.Start() } catch { throw "Porta $port ocupada. Encerre a instancia anterior." } finally { $listener.Stop() }
}
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$services = @()
$deadline = (Get-Date).AddSeconds(90)
try {
    foreach ($name in @('backend', 'frontend')) {
        $out = Join-Path $logDir "$name.out.log"
        $err = Join-Path $logDir "$name.err.log"
        $arguments = if ($name -eq 'backend') { @('server.js') } else { @('node_modules/next/dist/bin/next', 'dev', '-p', '3000') }
        $process = Start-Process -FilePath (Get-Command node).Source -ArgumentList $arguments -WorkingDirectory (Join-Path $PSScriptRoot $name) -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
        $services += @{ Name = $name; Process = $process; Files = @($out, $err); Lines = @(0, 0) }
        Write-Host "[INICIANDO][$name] PID $($process.Id)" -ForegroundColor Cyan
    }
    Write-Host '[ACESSO] Frontend: http://localhost:3000 | API: http://localhost:8080' -ForegroundColor Green
    Write-Host '[LOGS] logs/ | Ctrl+C encerra os dois servidores. Aguarde o Ready do frontend.'
    while ($true) {
        foreach ($service in $services) {
            for ($i = 0; $i -lt 2; $i++) {
                $lines = @(Get-Content -LiteralPath $service.Files[$i] -Encoding UTF8 -ErrorAction SilentlyContinue)
                for ($j = $service.Lines[$i]; $j -lt $lines.Count; $j++) {
                    $color = if ($i -eq 1) { 'Yellow' } else { 'Gray' }
                    Write-Host "[$($service.Name.ToUpper())] $($lines[$j])" -ForegroundColor $color
                }
                $service.Lines[$i] = $lines.Count
            }
            if ($service.Process.HasExited) { throw "$($service.Name) encerrou (codigo $($service.Process.ExitCode)). Consulte logs/." }
        }
        if ($SmokeTest) {
            $frontendReady = $false; $backendReady = $false
            try { $frontendReady = (Invoke-WebRequest 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch {}
            try { Invoke-WebRequest 'http://localhost:8080/users/account' -UseBasicParsing -TimeoutSec 2 | Out-Null } catch {
                $backendReady = $_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401
            }
            if ($frontendReady -and $backendReady) { Write-Host '[PASSOU] Frontend HTTP 200 e API HTTP 401 sem sessao.' -ForegroundColor Green; break }
            if ((Get-Date) -gt $deadline) { throw 'Tempo limite aguardando os servidores.' }
        }
        Start-Sleep -Milliseconds 300
    }
} finally {
    foreach ($service in $services) {
        if (-not $service.Process.HasExited) {
            Start-Process -FilePath taskkill.exe -ArgumentList @('/PID', "$($service.Process.Id)", '/T', '/F') -WindowStyle Hidden -Wait
        }
    }
    Write-Host '[ENCERRADO] Servidores finalizados.' -ForegroundColor Cyan
}
