[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][ValidateSet('Professor','Shutdown','Expo')][string]$Action,
  [Parameter(Mandatory=$true)][string]$Approval,
  [decimal]$VerifiedCreditUsd = 0,
  [switch]$ModelAccessVerified,
  [switch]$PublicSecurityVerified,
  [switch]$LedgerCapacityReviewed,
  [switch]$QualitySmokePassed
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Set-Location (Join-Path $PSScriptRoot '..')
function Invoke-GuideNode {
  & node @args
  if ($LASTEXITCODE -ne 0) { throw 'Guide operation failed. Stop; use Shutdown if paid activation may have occurred.' }
}
$guideWrangler = 'worker/node_modules/wrangler/bin/wrangler.js'
if ($Action -eq 'Shutdown') {
  if ($Approval -cne 'SHUTDOWN') { throw 'Explicit shutdown approval required.' }
  # Backend first. Known previously inspected verification-only version, same DO.
  # No dependence on a new build, current source seal or new secret.
  Invoke-GuideNode $guideWrangler rollback c3dec7ab-f201-4abf-bd62-32caed7c3ced --yes --message 'Emergency paid AI shutdown; preserve durable ledger' --config worker/wrangler.jsonc
  Invoke-GuideNode dev/prepare-guide-expo.js --inspect-previous-verification
  return
}
if (!$ModelAccessVerified -or !$PublicSecurityVerified -or !$LedgerCapacityReviewed) {
  throw 'Review project model access/quotas, public security and existing durable capacity first. Never assume zero history.'
}
if ($Action -eq 'Professor') {
  if ($Approval -cne 'DEPLOY PROFESSOR 9/9/80' -or $VerifiedCreditUsd -le 9) { throw 'Separate professor approval and verified credit above $9 required.' }
  Invoke-GuideNode dev/prepare-guide-expo.js --check-bundle --professor
  Invoke-GuideNode dev/prepare-guide-expo.js --inspect-previous-verification
  $guideConfig = 'worker/tmp/guide-professor-live.jsonc'
} else {
  if ($Approval -cne 'PROMOTE EXPO 90/90/600' -or $VerifiedCreditUsd -lt 100 -or !$QualitySmokePassed) {
    throw 'Separate expo approval, verified current credit >= $100 and passed real-model smoke required.'
  }
  Invoke-GuideNode dev/prepare-guide-expo.js --check-bundle --professor
  Invoke-GuideNode dev/prepare-guide-expo.js --check-bundle
  $guideProfessorSeal = Get-Content -LiteralPath 'tmp/guide-professor-bundle.json' -Raw | ConvertFrom-Json
  $guideExpoSeal = Get-Content -LiteralPath 'tmp/guide-expo-bundle.json' -Raw | ConvertFrom-Json
  if ($guideProfessorSeal.codeSha256 -cne $guideExpoSeal.codeSha256) { throw 'Promotion must use identical AI code.' }
  try { Invoke-GuideNode dev/prepare-guide-expo.js --inspect-live --professor }
  catch { Invoke-GuideNode dev/prepare-guide-expo.js --inspect-previous-verification }
  $guideConfig = 'worker/tmp/guide-expo-live.jsonc'
}
# Upload the exact sealed professor bundle for BOTH events. No rebuild/model change.
$guideBundle = (Resolve-Path -LiteralPath 'tmp/guide-professor-worker/public-guide.js').Path
Invoke-GuideNode $guideWrangler deploy $guideBundle --no-bundle --config $guideConfig --name rutgers-core-guide
if ($Action -eq 'Professor') { Invoke-GuideNode dev/prepare-guide-expo.js --inspect-live --professor }
else { Invoke-GuideNode dev/prepare-guide-expo.js --inspect-live }
