# Run the separate Admin submission only against the disposable audit cluster.
if ($env:AUDIT_ISOLATED -ne 'yes') { throw 'Isolated audit required' }
$root=Join-Path $env:TEMP 'aair-system-audit-20261222'
$env:JAVA_HOME='C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
& mvn -q -o -f Source_code/backend/pom.xml "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" "-Daair.build.directory=$root\snapshot-maven" -DskipTests package *> "$root\snapshot-package.log"
if ($LASTEXITCODE -ne 0) { throw 'Snapshot package failed' }
$env:SPRING_PROFILES_ACTIVE='qa'; $env:SERVER_PORT='18082'
$env:DB_URL='jdbc:postgresql://127.0.0.1:55439/postgres'; $env:DB_USERNAME='postgres'; $env:DB_PASSWORD=''
$env:JWT_SECRET=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
$env:FRONTEND_ORIGIN='http://localhost:5176'; $env:AAIR_DEV_API_TARGET='http://127.0.0.1:18082'
$env:MAIL_HOST='127.0.0.1'; $env:MAIL_PORT='11025'
$env:UPLOAD_DIRECTORY=Join-Path $root 'snapshot-uploads'; $env:APP_MANUAL_RESULT_HISTORY_DIRECTORY=Join-Path $root 'snapshot-history'
$env:AUDIT_PASSWORD=(Get-Content (Join-Path $root 'qa-password') -Raw).Trim(); $env:AUDIT_PROFILE_DIR=Join-Path $root 'chrome-snapshot'
$front=Join-Path $root 'snapshot-frontend'; $junction=Join-Path $front 'node_modules'
$backend=$null; $vite=$null
try {
  New-Item -ItemType Junction -Path $junction -Target (Resolve-Path 'frontend/node_modules').Path | Out-Null
  $jar=Join-Path $root 'snapshot-maven/aair-backend-1.0.0.jar'
  $backend=Start-Process -FilePath (Get-Command java).Source -ArgumentList @('-jar',('"'+$jar+'"')) -WindowStyle Hidden -PassThru -RedirectStandardOutput "$root\snapshot-backend.log" -RedirectStandardError "$root\snapshot-backend-err.log"
  $vite=Start-Process -FilePath (Get-Command node).Source -ArgumentList @('node_modules/vite/bin/vite.js','--configLoader','runner','--port','5176','--host','127.0.0.1','--bypass-lock') -WorkingDirectory $front -WindowStyle Hidden -PassThru -RedirectStandardOutput "$root\snapshot-vite.log" -RedirectStandardError "$root\snapshot-vite-err.log"
  $ready=$false
  for($i=0;$i -lt 60;$i++) {
    if($backend.HasExited -or $vite.HasExited){break}
    try { $a=Invoke-WebRequest 'http://127.0.0.1:18082/api/auth/csrf' -NoProxy -TimeoutSec 2; $b=Invoke-WebRequest 'http://127.0.0.1:5176/main/HTML/Home/signIn.html' -NoProxy -TimeoutSec 2; if($a.StatusCode -eq 200 -and $b.StatusCode -eq 200){$ready=$true;break} } catch {}
    Start-Sleep -Seconds 1
  }
  if(-not $ready){throw 'Snapshot services did not start'}
  & node docs/audit/snapshot_probe.mjs
  if($LASTEXITCODE -ne 0){throw 'Snapshot browser probe failed'}
} finally {
  if($vite -and -not $vite.HasExited){Stop-Process -Id $vite.Id -Force}
  if($backend -and -not $backend.HasExited){Stop-Process -Id $backend.Id -Force}
  if(Test-Path -LiteralPath $junction){Remove-Item -LiteralPath $junction -Force}
  Remove-Item Env:AUDIT_PASSWORD -ErrorAction SilentlyContinue
}
