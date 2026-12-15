@echo off
setlocal
cd /d "%~dp0"
set "PHP=C:\xampp\php\php.exe"
if not exist "%PHP%" set "PHP=php"
set "DB_HOST=127.0.0.1"
set "DB_USER=root"
set "DB_NAME=mapindo_demo"
set "DB_PASS=%MAPINDO_LOCAL_PASS%"
if defined MAPINDO_LOCAL_USER set "DB_USER=%MAPINDO_LOCAL_USER%"
set "APP_URL=http://127.0.0.1:8080"
set "DEMO_MODE=true"
set "DEMO_ACCOUNTS=customer@example.test,admin@example.test"
if exist backend\mapindo-config.php goto refuse
if exist backend\.env goto refuse
"%PHP%" local\start.php
if errorlevel 1 goto end
"%PHP%" -S 127.0.0.1:8080 -t dist local\router.php
goto end
:refuse
echo Gunakan hasil ekstrak bersih untuk demo lokal tanpa konfigurasi hosting.
:end
pause
