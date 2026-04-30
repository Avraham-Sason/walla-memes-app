function Read-ProjectDotEnvFile {
  param([string]$Path)

  if (-not (Test-Path -LiteralPath $Path)) {
    throw "Required env file was not found: $Path"
  }

  $values = @{}

  foreach ($line in Get-Content -LiteralPath $Path) {
    $trimmedLine = $line.Trim()

    if ($trimmedLine.Length -eq 0 -or $trimmedLine.StartsWith("#")) {
      continue
    }

    if ($trimmedLine -notmatch "^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$") {
      continue
    }

    $name = $matches[1]
    $value = $matches[2].Trim()

    if (
      ($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'"))
    ) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    $values[$name] = $value
  }

  return $values
}

function Get-ProjectRequiredEnvValue {
  param(
    [hashtable]$Values,
    [string]$Name,
    [string]$Source
  )

  if (-not $Values.ContainsKey($Name) -or [string]::IsNullOrWhiteSpace([string]$Values[$Name])) {
    throw "Missing required environment variable '$Name' in $Source."
  }

  return [string]$Values[$Name]
}

function Get-ProjectRequiredPort {
  param(
    [string]$Value,
    [string]$Name
  )

  $port = 0

  if (-not [int]::TryParse($Value, [ref]$port) -or $port -lt 1 -or $port -gt 65535) {
    throw "Environment variable '$Name' must be a valid TCP port."
  }

  return $port
}

function Get-ProjectRequiredUriPort {
  param(
    [string]$Value,
    [string]$Name
  )

  try {
    $uri = [System.Uri]$Value
  }
  catch {
    throw "Environment variable '$Name' must be a valid URI."
  }

  if ($uri.Port -lt 1 -or $uri.Port -gt 65535) {
    throw "Environment variable '$Name' must include an explicit TCP port."
  }

  return $uri.Port
}

function Get-ProjectEnvironment {
  param([string]$Root)

  $serverEnvPath = Join-Path $Root "server\.env"
  $clientEnvPath = Join-Path $Root "client\.env.local"
  $serverEnv = Read-ProjectDotEnvFile -Path $serverEnvPath
  $clientEnv = Read-ProjectDotEnvFile -Path $clientEnvPath
  $port = Get-ProjectRequiredPort `
    -Value (Get-ProjectRequiredEnvValue -Values $serverEnv -Name "PORT" -Source $serverEnvPath) `
    -Name "PORT"
  $clientOrigin = Get-ProjectRequiredEnvValue -Values $serverEnv -Name "CLIENT_ORIGIN" -Source $serverEnvPath
  $apiUrl = Get-ProjectRequiredEnvValue -Values $clientEnv -Name "NEXT_PUBLIC_API_URL" -Source $clientEnvPath
  $mongoUri = Get-ProjectRequiredEnvValue -Values $serverEnv -Name "MONGO_URI" -Source $serverEnvPath
  $clientPort = Get-ProjectRequiredUriPort -Value $clientOrigin -Name "CLIENT_ORIGIN"
  $mongoPort = Get-ProjectRequiredUriPort -Value $mongoUri -Name "MONGO_URI"

  [pscustomobject]@{
    AppPorts = @($clientPort, $port)
    ApiUrl = $apiUrl
    ClientOrigin = $clientOrigin
    MongoPort = $mongoPort
  }
}
