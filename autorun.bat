@echo off
setlocal enableextensions

:: =====================================================
:: CEK ADMINISTRATOR
:: =====================================================

net session >nul 2>&1

if %errorlevel% neq 0 (
    echo.
    echo ========================================
    echo   MEMINTA AKSES ADMINISTRATOR
    echo ========================================
    echo.

    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)


:: =====================================================
:: TITLE
:: =====================================================

title YUUTA WHATSAPP ASSISTANT

echo.
echo ========================================
echo   YUUTA WHATSAPP ASSISTANT
echo ========================================
echo.


:: =====================================================
:: DOCKER DESKTOP
:: =====================================================

echo [1/4] Menjalankan Docker Desktop...

start "" "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"


:: =====================================================
:: TUNGGU DOCKER (DELAY 15 DETIK)
:: =====================================================

echo.
echo [2/4] Menunggu Docker Desktop inisialisasi (15 detik)...
timeout /t 15 /nobreak >nul


:: =====================================================
:: DOCKER CONTAINER
:: =====================================================

echo.
echo [3/4] Menjalankan WAHA...

set "DOCKER=%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin\docker.exe"

"%DOCKER%" start waha >nul 2>&1

if %errorlevel% neq 0 (
    echo.
    echo [!] Container WAHA belum berjalan/tersedia.
    echo [!] Mencoba menggunakan docker compose...
    echo.

    if exist "C:\waha-bot" (
        cd /d C:\waha-bot
        "%DOCKER%" compose up -d
    )

    if %errorlevel% neq 0 (
        echo.
        echo [ERROR] Docker / WAHA gagal dijalankan.
        pause
        exit /b 1
    )
)

echo.
echo [OK] WAHA berhasil dijalankan.


:: =====================================================
:: TUNGGU WAHA READY
:: =====================================================

echo.
echo [4/4] Menyiapkan layanan WAHA...
timeout /t 5 /nobreak >nul


:: =====================================================
:: JALANKAN NODE.JS
:: =====================================================

echo.
echo ========================================
echo   MENJALANKAN NODE.JS
echo ========================================
echo.

cd /d C:\waha-bot\src

if not exist "app.js" (
    echo.
    echo [ERROR] app.js tidak ditemukan!
    echo.
    echo Lokasi yang dicek:
    echo C:\waha-bot\src\app.js
    echo.
    pause
    exit /b 1
)

node app.js


:: =====================================================
:: SELESAI / ERROR
:: =====================================================

echo.
echo ========================================
echo   NODE.JS BERHENTI
echo ========================================
echo.

pause