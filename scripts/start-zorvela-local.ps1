# Script unificado para encender todo el entorno local de ZORVELA (MySQL + API .NET 10 + Frontend Vite)
# Uso directo o mediante Acceso Directo en el Escritorio (Iniciar_ZORVELA.bat).

$ErrorActionPreference = 'Continue'
$repoRoot = Split-Path -Parent $PSScriptRoot
$apiScript = Join-Path $PSScriptRoot 'start-api-local.ps1'
$frontendDir = Join-Path $repoRoot 'frontend'

Write-Host ""
Write-Host "=====================================================" -ForegroundColor DarkYellow
Write-Host "   INICIANDO ENTORNO LOCAL ZORVELA (Yanbal)" -ForegroundColor White
Write-Host "=====================================================" -ForegroundColor DarkYellow

# 1. Verificar / intentar iniciar MySQL80
$mysql = Get-Service -Name 'MySQL80' -ErrorAction SilentlyContinue
if ($null -eq $mysql) {
  Write-Host "[!] Servicio MySQL80 no detectado en este equipo." -ForegroundColor Yellow
} elseif ($mysql.Status -ne 'Running') {
  Write-Host "[*] Intentando iniciar MySQL80..." -ForegroundColor Cyan
  try {
    Start-Service -Name 'MySQL80' -ErrorAction Stop
    Write-Host "[OK] MySQL80 iniciado correctamente." -ForegroundColor Green
  } catch {
    Write-Host "[!] No se pudo iniciar MySQL80 sin permisos de Administrador." -ForegroundColor Yellow
    Write-Host "    Tip: Ejecuta una vez en PowerShell (Administrador):" -ForegroundColor Gray
    Write-Host "    Set-Service -Name MySQL80 -StartupType Automatic; Start-Service MySQL80" -ForegroundColor Cyan
    Write-Host "    La API seguira intentando reconectar cada 4 segundos automaticamente." -ForegroundColor Gray
  }
} else {
  Write-Host "[OK] MySQL80 ya esta encendido." -ForegroundColor Green
}

# 2. Encender Backend .NET 10 en puerto 5075 si no esta activo
$userDotnetDir = Join-Path $HOME '.dotnet'
$userDotnetExe = Join-Path $userDotnetDir 'dotnet.exe'
$dotnetCmd = if (Test-Path $userDotnetExe) {
  $env:DOTNET_ROOT = $userDotnetDir
  $env:PATH = "$userDotnetDir;$env:PATH"
  $userDotnetExe
} else {
  'dotnet'
}

$apiListening = Get-NetTCPConnection -LocalPort 5075 -State Listen -ErrorAction SilentlyContinue
$hasNet10Sdk = (& $dotnetCmd --list-sdks 2>$null | Select-String '^10\.').Count -gt 0
$hasNet10Runtime = (& $dotnetCmd --list-runtimes 2>$null | Select-String 'Microsoft\.NETCore\.App 10\.').Count -gt 0
if ($apiListening) {
  Write-Host "[OK] Backend API ya esta activo en http://localhost:5075" -ForegroundColor Green
} elseif (-not $hasNet10Sdk -and -not $hasNet10Runtime) {
  Write-Host "[!] No se detecto .NET 10 SDK/Runtime instalado en este equipo." -ForegroundColor Yellow
  Write-Host "    Instala .NET 10 una sola vez ejecutando:" -ForegroundColor Gray
  Write-Host "    winget install Microsoft.DotNet.SDK.10" -ForegroundColor Cyan
  Write-Host "    (Se iniciara el frontend en modo local mientras tanto)" -ForegroundColor Gray
} else {
  Write-Host "[*] Abriendo Backend (.NET 10 API) en http://localhost:5075 ..." -ForegroundColor Cyan
  Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-ExecutionPolicy', 'Bypass',
    '-Command', "& '$apiScript'"
  ) -WindowStyle Normal
}

# 3. Encender Frontend Vite en puerto 5173 si no esta activo
$feListening = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if ($feListening) {
  Write-Host "[OK] Frontend Vite ya esta activo en http://localhost:5173" -ForegroundColor Green
} else {
  Write-Host "[*] Abriendo Frontend (Vite + React) en http://localhost:5173 ..." -ForegroundColor Cyan
  Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-ExecutionPolicy', 'Bypass',
    '-Command', "Set-Location '$frontendDir'; npm run dev -- --host --port 5173"
  ) -WindowStyle Normal
}

# 4. Esperar brevemente hasta que Vite responda y abrir en el navegador
Write-Host "[*] Esperando disponibilidad de http://localhost:5173 ..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 25; $i++) {
  Start-Sleep -Milliseconds 700
  $check = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
  if ($check) { $ready = $true; break }
}

if ($ready) {
  $lanIps = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|Bluetooth' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress
  Write-Host "[OK] ZORVELA lista en http://localhost:5173" -ForegroundColor Green
  foreach ($ip in $lanIps) {
    Write-Host "[OK] Acceso desde celular (mismo Wi-Fi): http://$ip`:5173" -ForegroundColor Cyan
  }
  Start-Process "http://localhost:5173"
} else {
  Write-Host "[*] Los servicios siguen arrancando; abre http://localhost:5173 en unos segundos." -ForegroundColor Yellow
}
