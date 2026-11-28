param([Parameter(Mandatory=$true)][ValidateSet('OPENAI_API_KEY','GUIDE_TURNSTILE_SECRET_KEY','GUIDE_CLIENT_HASH_SECRET')][string]$Name)
$ErrorActionPreference = 'Stop'
Set-Location 'C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration'
if ((git branch --show-current) -ne 'codex/ai-guide-launch-integration') { throw 'Wrong integration branch.' }
if (Test-Path Env:GUIDE_PRODUCTION_SECRET_INPUT) { throw 'Use a fresh PowerShell window.' }
if ($Name -eq 'GUIDE_CLIENT_HASH_SECRET') {
  node dev/check-guide-cloudflare-production.js --install-secret GUIDE_CLIENT_HASH_SECRET
  if ($LASTEXITCODE -ne 0) { throw 'Production hash secret operation stopped.' }
  return
}
$guidePrivate = Read-Host ($Name + ' for rutgers-core-guide only (hidden)') -AsSecureString
$guidePrivatePtr = [IntPtr]::Zero
try {
  $guidePrivatePtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($guidePrivate)
  [Environment]::SetEnvironmentVariable('GUIDE_PRODUCTION_SECRET_INPUT', [Runtime.InteropServices.Marshal]::PtrToStringBSTR($guidePrivatePtr), 'Process')
  node dev/check-guide-cloudflare-production.js --install-secret $Name
  if ($LASTEXITCODE -ne 0) { throw 'Production secret operation stopped; no private output printed.' }
} finally {
  [Environment]::SetEnvironmentVariable('GUIDE_PRODUCTION_SECRET_INPUT', $null, 'Process')
  if ($guidePrivatePtr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($guidePrivatePtr) }
  $guidePrivate.Dispose()
}
