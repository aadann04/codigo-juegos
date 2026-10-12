@echo off
rem Arranca Plato Offline en Windows con doble clic.
rem   1. Usa el Node portátil de .portable\node (lo instala windows-setup.cmd).
rem   2. Evita la suspensión solo mientras corre (SetThreadExecutionState, como caffeinate en la Mac).
rem   3. Muestra la dirección y el QR, y abre /host en el navegador.
rem No descarga nada: arranca igual sin internet (por ejemplo, en el router portátil).
rem Variables opcionales: PORT (8080), RECREO_NO_BROWSER=1 para no abrir el navegador.
setlocal EnableExtensions
chcp 65001 >nul
call "%~dp0windows-env.cmd"
cd /d "%RECREO_ROOT%"
title Plato Offline

if not exist "%PORTABLE%\node\node.exe" goto :setup
if not exist "%RECREO_ROOT%\node_modules" goto :setup
if not exist "%RECREO_ROOT%\apps\web\dist\index.html" goto :setup
if not defined PORT set "PORT=8080"

node "%RECREO_ROOT%\scripts\windows-run.mjs"
echo.
echo Plato Offline se detuvo.
pause
exit /b 0

:setup
echo Falta la instalación. Primero abre scripts\windows-setup.cmd con doble clic.
pause
exit /b 1
