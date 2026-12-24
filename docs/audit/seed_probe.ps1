# Run only against the disposable cluster created for this audit.
if ($env:AUDIT_ISOLATED -ne 'yes') { throw 'Isolated audit authorization required' }
$root = Join-Path $env:TEMP 'aair-system-audit-20261222'
$psql = 'C:\Program Files\PostgreSQL\18\bin\psql.exe'
$jar = (Resolve-Path 'backend/.build-audit-runtime/aair-backend-1.0.0.jar').Path
$sqlArgs = @('-h','127.0.0.1','-p','55439','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-At','-c')
& $psql @sqlArgs 'CREATE TABLE audit_password_baseline AS SELECT id,password FROM users' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not prepare isolated baseline' }
$env:SPRING_PROFILES_ACTIVE='local-seed'
$env:SERVER_PORT='18081'
$env:DB_URL='jdbc:postgresql://127.0.0.1:55439/postgres'
$env:DB_USERNAME='postgres'
$env:DB_PASSWORD=''
$env:JWT_SECRET=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
$env:AAIR_LOCAL_TEST_PASSWORD=[guid]::NewGuid().ToString('N')
$env:MAIL_HOST='127.0.0.1'
$env:MAIL_PORT='11025'
$env:UPLOAD_DIRECTORY=Join-Path $root 'seed-uploads'
$env:APP_MANUAL_RESULT_HISTORY_DIRECTORY=Join-Path $root 'seed-history'
$process = Start-Process -FilePath (Get-Command java).Source -ArgumentList @('-jar',('"'+$jar+'"')) -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $root 'seed-out.log') -RedirectStandardError (Join-Path $root 'seed-err.log')
try {
  $ready=$false
  for ($i=0; $i -lt 90; $i++) {
    if ($process.HasExited) { break }
    try {
      $response=Invoke-WebRequest -Uri 'http://127.0.0.1:18081/api/auth/csrf' -TimeoutSec 2
      if ($response.StatusCode -eq 200 -and (Select-String -Path (Join-Path $root 'seed-out.log') -Pattern 'Synchronized shared test password' -Quiet)) { $ready=$true; break }
    } catch {}
    Start-Sleep -Seconds 1
  }
  if (-not $ready) { throw 'Isolated local-seed backend did not become healthy' }
  $counts=(& $psql @sqlArgs 'SELECT json_build_object(''existing'',count(*),''changed'',count(*) FILTER (WHERE u.password<>b.password),''distinct_passwords'',count(DISTINCT u.password)) FROM users u JOIN audit_password_baseline b ON b.id=u.id') | ConvertFrom-Json
  $counts | Add-Member -NotePropertyName 'profile' -NotePropertyValue 'local-seed'
  $counts | ConvertTo-Json | Set-Content -Encoding utf8 'docs/audit/seed-results.json'
  $counts | Format-List
} finally {
  if (-not $process.HasExited) { Stop-Process -Id $process.Id -Force }
  & $psql @sqlArgs 'DROP TABLE audit_password_baseline' | Out-Null
  Remove-Item Env:AAIR_LOCAL_TEST_PASSWORD -ErrorAction SilentlyContinue
}
