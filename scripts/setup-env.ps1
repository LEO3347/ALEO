$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$examplePath = Join-Path $repoRoot '.env.example'
$envPath = Join-Path $repoRoot '.env'
if (-not (Test-Path -LiteralPath $examplePath)) { throw '.env.example no se encontró.' }
$adminEmail = Read-Host 'Correo que usarás para administrar Aleo Huellitas'
if ($adminEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') { throw 'Escribe una dirección de correo válida.' }
function New-HexSecret([int]$bytes) { [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes($bytes)).ToLowerInvariant() }
$content = Get-Content -LiteralPath $examplePath -Raw
$content = $content.Replace('replace-with-a-long-random-database-password', (New-HexSecret 32))
$content = $content.Replace('admin@example.com', $adminEmail)
$content = $content.Replace('replace-with-at-least-16-random-characters', (New-HexSecret 24))
$content = $content.Replace('replace-with-at-least-32-random-characters', (New-HexSecret 32))
[IO.File]::WriteAllText($envPath, $content, [Text.UTF8Encoding]::new($false))
Write-Host '.env creado con secretos aleatorios. Conserva el archivo privado y no lo subas a Git.'
