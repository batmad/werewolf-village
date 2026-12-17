@echo off
setlocal EnableExtensions

rem Disposable local Docker acceptance. Uses a unique Compose project and volume.
rem Never point this script at a live production room or an existing Compose project.
set "COMPOSE_PROJECT_NAME=werewolf-acceptance-%RANDOM%-%RANDOM%"
set "TRUSTED_PROXY_IPS=127.0.0.1"
set "CI_CONTAINER_RECOVERY=true"
set "EVIDENCE_DIR=artifacts\docker-local\%COMPOSE_PROJECT_NAME%"
set "FAILED=1"

if not exist "%EVIDENCE_DIR%" (
  mkdir "%EVIDENCE_DIR%"
  if errorlevel 1 (echo ERROR: Cannot create evidence directory.& exit /b 2)
)

> "%EVIDENCE_DIR%\preflight.txt" echo Werewolf Village Docker acceptance preflight
>> "%EVIDENCE_DIR%\preflight.txt" echo Compose project: %COMPOSE_PROJECT_NAME%
>> "%EVIDENCE_DIR%\preflight.txt" echo Started: %DATE% %TIME%

where node >nul 2>&1
if errorlevel 1 (echo ERROR: Node.js is not installed.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)
node --version >> "%EVIDENCE_DIR%\preflight.txt" 2>&1
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(a<22||(a===22&&b<13))process.exit(1)" >nul 2>&1
if errorlevel 1 (echo ERROR: Node.js 22.13 or newer is required.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)
npm --version >> "%EVIDENCE_DIR%\preflight.txt" 2>&1

where docker >nul 2>&1
if errorlevel 1 (echo ERROR: Docker CLI is not installed.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)
docker version > "%EVIDENCE_DIR%\docker-version.txt" 2>&1
if errorlevel 1 (echo ERROR: Docker Desktop engine is unavailable. See docker-version.txt.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)
docker compose version > "%EVIDENCE_DIR%\compose-version.txt" 2>&1
if errorlevel 1 (echo ERROR: Docker Compose v2 is unavailable.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)
docker info > "%EVIDENCE_DIR%\docker-info.txt" 2>&1
if errorlevel 1 (echo ERROR: Docker Desktop engine is not running. See docker-info.txt.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)

powershell -NoProfile -Command "$p=Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue; if($p){$p | Select-Object LocalAddress,LocalPort,OwningProcess | Format-Table -AutoSize; exit 1}else{exit 0}" > "%EVIDENCE_DIR%\port-3000.txt" 2>&1
if errorlevel 1 (echo ERROR: Port 3000 is already in use. Stop the owning application and retry.>>"%EVIDENCE_DIR%\preflight.txt" & goto :preflight_blocked)

echo [1/8] Verify locked dependencies and frozen application files
node deploy/verify-lock.mjs || goto :collect
node deploy/verify-frozen-build.mjs || goto :collect

echo [2/8] Validate isolated Compose configuration
docker compose config --quiet || goto :collect
docker compose config > "%EVIDENCE_DIR%\compose-resolved.yaml" 2>&1
if errorlevel 1 goto :collect

echo [3/8] Build and start hardened production container
docker compose up --build -d --wait --wait-timeout 120 || goto :collect

echo [4/8] HTTP smoke
npm run smoke -- http://127.0.0.1:3000 || goto :collect

echo [5/8] Production HTTP and security acceptance
npm run production:acceptance -- http://127.0.0.1:3000 || goto :collect

echo [6/8] Authenticated gameplay acceptance - 5 players
npm run production:gameplay -- http://127.0.0.1:3000 5 || goto :collect

echo [7/8] Authenticated gameplay acceptance - 15 players
npm run production:gameplay -- http://127.0.0.1:3000 15 || goto :collect

echo [8/8] Persistent session across container replacement
node deploy/container-recovery-acceptance.mjs || goto :collect

set "FAILED=0"

:collect
echo Capturing Docker evidence in %EVIDENCE_DIR%
docker compose ps --all > "%EVIDENCE_DIR%\ps.txt" 2>&1
docker compose logs --no-color > "%EVIDENCE_DIR%\compose.log" 2>&1
docker compose images > "%EVIDENCE_DIR%\images.txt" 2>&1
for /f "delims=" %%I in ('docker compose ps -q werewolf 2^>nul') do set "CONTAINER_ID=%%I"
if defined CONTAINER_ID docker inspect "%CONTAINER_ID%" > "%EVIDENCE_DIR%\container-inspect.json" 2>&1
if "%FAILED%"=="0" goto :cleanup_success

echo ERROR: Docker acceptance failed. The isolated stack is retained for debugging.
echo Project: %COMPOSE_PROJECT_NAME%
echo Evidence: %EVIDENCE_DIR%
echo Cleanup after review: set COMPOSE_PROJECT_NAME=%COMPOSE_PROJECT_NAME% ^&^& docker compose down --volumes --remove-orphans
exit /b 1

:preflight_blocked
echo Docker acceptance preflight blocked. No container stack was created.
echo Diagnostics: %EVIDENCE_DIR%
type "%EVIDENCE_DIR%\preflight.txt"
exit /b 2

:cleanup_success
docker compose down --volumes --remove-orphans
if errorlevel 1 (echo ERROR: acceptance passed but isolated stack cleanup failed.& exit /b 1)
echo PASS: Docker production acceptance completed.
echo Evidence: %EVIDENCE_DIR%
exit /b 0
