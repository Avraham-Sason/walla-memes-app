param(
  [string]$Root = (Split-Path -Parent $MyInvocation.MyCommand.Path),
  [int[]]$AppPorts
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ProjectEnvScript = Join-Path $Root "project-env.ps1"
. $ProjectEnvScript
$ProjectEnvironment = Get-ProjectEnvironment -Root $Root

if (-not $AppPorts -or $AppPorts.Count -eq 0) {
  $AppPorts = $ProjectEnvironment.AppPorts
}

function Write-Step {
  param([string]$Message)

  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Stop-PortListeners {
  param(
    [int[]]$Ports,
    [string[]]$ExcludedProcessNames = @()
  )

  $listeners = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $Ports -contains $_.LocalPort }

  if (-not $listeners) {
    Write-Host "No listeners found on ports: $($Ports -join ', ')."
    return
  }

  $processIds = $listeners |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Where-Object { $_ -gt 0 }

  foreach ($processId in $processIds) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue

    if (-not $process) {
      continue
    }

    if ($ExcludedProcessNames -contains $process.ProcessName) {
      Write-Host "Skipping $($process.ProcessName) on PID $processId."
      continue
    }

    $portsForProcess = ($listeners |
      Where-Object { $_.OwningProcess -eq $processId } |
      Select-Object -ExpandProperty LocalPort -Unique) -join ", "

    Write-Host "Stopping $($process.ProcessName) on PID $processId for port(s): $portsForProcess."
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
  }
}

Write-Step "Stopping app processes on ports $($AppPorts -join ', ')"
Stop-PortListeners -Ports $AppPorts

Write-Step "MongoDB is intentionally left running."
