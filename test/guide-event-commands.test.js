import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('PowerShell release script parses and rejects absent authorization/funding/gates before any node/deploy call', { skip: process.platform !== 'win32' }, () => {
  const script = `
    $ErrorActionPreference = 'Stop'
    $tokens = $null; $errors = $null
    [System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path 'dev/deploy-guide-event.ps1'), [ref]$tokens, [ref]$errors) | Out-Null
    if ($errors.Count) { throw 'Invalid release script' }
    $global:guideCalls = 0
    function global:node { $global:guideCalls++; throw 'Unexpected remote command' }
    $cases = @(
      @{ Action='Professor'; Approval='DEPLOY PROFESSOR 9/9/80' },
      @{ Action='Professor'; Approval='DEPLOY PROFESSOR 9/9/80'; VerifiedCreditUsd=9; ModelAccessVerified=$true; PublicSecurityVerified=$true; LedgerCapacityReviewed=$true },
      @{ Action='Professor'; Approval='wrong'; VerifiedCreditUsd=10; ModelAccessVerified=$true; PublicSecurityVerified=$true; LedgerCapacityReviewed=$true },
      @{ Action='Expo'; Approval='PROMOTE EXPO 90/90/600'; VerifiedCreditUsd=10; ModelAccessVerified=$true; PublicSecurityVerified=$true; LedgerCapacityReviewed=$true; QualitySmokePassed=$true },
      @{ Action='Expo'; Approval='PROMOTE EXPO 90/90/600'; VerifiedCreditUsd=100; ModelAccessVerified=$true; PublicSecurityVerified=$true; LedgerCapacityReviewed=$true },
      @{ Action='Shutdown'; Approval='wrong' }
    )
    foreach ($case in $cases) {
      $rejected = $false
      try { & './dev/deploy-guide-event.ps1' @case } catch {
        if ($_.CategoryInfo.Category -eq 'SecurityError') { throw }
        $rejected = $true
      }
      if (!$rejected) { throw 'Guard accepted invalid release' }
    }
    if ($global:guideCalls -ne 0) { throw 'Guard dispatched before approval' }
    Write-Output 'release guards passed; zero node calls'
  `;
  assert.match(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'RemoteSigned', '-Command', script], { encoding: 'utf8' }), /zero node calls/);
});

test('professor release at verified $9.98 selects only professor config, sealed bundle and post-deploy professor inspection', { skip: process.platform !== 'win32' }, () => {
  // Every node invocation and path lookup is replaced; this never runs Wrangler.
  const script = `
    $ErrorActionPreference = 'Stop'
    $global:guideCommandCalls = [System.Collections.Generic.List[object]]::new()
    function global:node { $global:guideCommandCalls.Add(@($args)); $global:LASTEXITCODE = 0 }
    function global:Resolve-Path { [pscustomobject]@{ Path = 'C:/offline-professor-bundle.js' } }
    & './dev/deploy-guide-event.ps1' -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd 9.98 -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
    ConvertTo-Json -InputObject @($global:guideCommandCalls.ToArray()) -Compress -Depth 5
  `;
  const calls = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'RemoteSigned', '-Command', script], { encoding: 'utf8' }));
  assert.deepEqual(calls.slice(0, 2), [
    ['dev/prepare-guide-expo.js', '--check-bundle', '--professor'],
    ['dev/prepare-guide-expo.js', '--inspect-previous-verification']
  ]);
  const deploys = calls.filter(args => args.includes('deploy'));
  assert.equal(deploys.length, 1);
  assert.deepEqual(deploys[0], ['worker/node_modules/wrangler/bin/wrangler.js', 'deploy', 'C:/offline-professor-bundle.js',
    '--no-bundle', '--config', 'worker/tmp/guide-professor-live.jsonc', '--name', 'rutgers-core-guide']);
  assert.deepEqual(calls.at(-1), ['dev/prepare-guide-expo.js', '--inspect-live', '--professor']);
  assert.ok(!calls.flat().includes('worker/tmp/guide-expo-live.jsonc'));
});

test('emergency shutdown rolls back the known paid-off version before inspection and requires no bundle', { skip: process.platform !== 'win32' }, () => {
  const script = `
    $ErrorActionPreference = 'Stop'
    $global:guideCommandCalls = [System.Collections.Generic.List[object]]::new()
    function global:node { $global:guideCommandCalls.Add(@($args)); $global:LASTEXITCODE = 0 }
    & './dev/deploy-guide-event.ps1' -Action Shutdown -Approval 'SHUTDOWN'
    ConvertTo-Json -InputObject @($global:guideCommandCalls.ToArray()) -Compress -Depth 5
  `;
  const calls = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'RemoteSigned', '-Command', script], { encoding: 'utf8' }));
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].slice(0, 4), ['worker/node_modules/wrangler/bin/wrangler.js', 'rollback',
    'c3dec7ab-f201-4abf-bd62-32caed7c3ced', '--yes']);
  assert.deepEqual(calls[1], ['dev/prepare-guide-expo.js', '--inspect-previous-verification']);
  assert.ok(!calls.flat().includes('--check-bundle'));
});
