@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>&1 || exit /b 1
where python >nul 2>&1 || exit /b 1
node deploy/verify-frozen-build.mjs || exit /b 1
node deploy/verify-lock.mjs || exit /b 1
python -m playwright --version || exit /b 1
set "RUN=artifacts\local-%RANDOM%-%RANDOM%"
mkdir "%RUN%" || exit /b 1
python deploy/browser-acceptance.py --require-react --players 5 --output "%RUN%/browser-5" || exit /b 1
python deploy/browser-acceptance.py --require-react --players 15 --output "%RUN%/browser-15" || exit /b 1
node deploy/multi-match-soak.mjs --backend=sqlite --matches=125 --report="%RUN%/endurance.json" || exit /b 1
node deploy/verify-endurance.mjs "%RUN%/endurance.json" > "%RUN%/endurance-verification.json" || exit /b 1
echo Local browser and endurance acceptance passed. Evidence: %RUN%
endlocal
