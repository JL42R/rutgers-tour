param([Parameter(Mandatory=$true)][ValidateSet('OpenAISecret','AccessProbe','Search','SecondSearch')][string]$Action)
$ErrorActionPreference = 'Stop'
Set-Location 'C:\dev\rutgers-tour-ai-live'
if ((git branch --show-current) -ne 'codex/ai-live-development') { throw 'Wrong branch.' }
$guideInputName = if ($Action -eq 'OpenAISecret') { 'GUIDE_SECRET_UPLOAD_VALUE' } else { 'GUIDE_STAGING_ACCESS_COOKIE' }
if (Test-Path ('Env:' + $guideInputName)) { throw 'Use a fresh PowerShell window; the temporary input variable is already set.' }
$guidePrompt = if ($Action -eq 'OpenAISecret') { 'OpenAI API key (hidden)' } else { 'Staging CF_Authorization cookie value only (hidden)' }
$guidePrivate = Read-Host $guidePrompt -AsSecureString
$guidePrivatePtr = [IntPtr]::Zero
try {
  $guidePrivatePtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($guidePrivate)
  [Environment]::SetEnvironmentVariable($guideInputName, [Runtime.InteropServices.Marshal]::PtrToStringBSTR($guidePrivatePtr), 'Process')
  if ($Action -eq 'OpenAISecret') { node dev/check-guide-cloudflare-staging.js --install-openai-secret }
  elseif ($Action -eq 'AccessProbe') { node dev/check-guide-cloudflare-search.js --probe }
  elseif ($Action -eq 'SecondSearch') { node dev/check-guide-cloudflare-search.js --allow-second-paid-request }
  else { node dev/check-guide-cloudflare-search.js --allow-one-paid-request }
  if ($LASTEXITCODE -ne 0) { throw 'Check stopped; do not retry a paid request automatically.' }
} finally {
  [Environment]::SetEnvironmentVariable($guideInputName, $null, 'Process')
  if ($guidePrivatePtr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($guidePrivatePtr) }
  $guidePrivate.Dispose()
}
