@echo off
rem Instalacion portatil de Plato Offline en Windows. Se abre con doble clic y se puede volver a correr.
rem No instala nada en el sistema: ni winget, ni instaladores, ni permisos de administrador,
rem ni cambios al PATH, al registro o a la energia. Borrar la carpeta deja Windows como estaba.
rem   1. Descarga el ZIP oficial de Node (la version mayor de .nvmrc) a .portable\node.
rem   2. Comprueba su SHA-256 contra SHASUMS256.txt de nodejs.org.
rem   3. Activa pnpm con el corepack de ese Node, en la version fijada en package.json.
rem   4. Instala dependencias y compila la interfaz.
rem Despues, para jugar: scripts\windows-start.cmd
setlocal EnableExtensions
chcp 65001 >nul
call "%~dp0windows-env.cmd"
cd /d "%RECREO_ROOT%"
title Plato Offline · instalación

echo Plato Offline · instalación portátil en %RECREO_ROOT%
echo.

echo "%RECREO_ROOT%" | findstr /i /c:"OneDrive" >nul && echo Aviso: la carpeta está dentro de OneDrive. Muévela a una carpeta corta fuera de OneDrive, por ejemplo C:\Users\%USERNAME%\plato-offline.
echo "%RECREO_ROOT%" | findstr /c:" " >nul && echo Aviso: la ruta tiene espacios. Se recomienda una carpeta corta como C:\Users\%USERNAME%\plato-offline.

rem Herramientas que ya trae Windows 10 (1803 o más nuevo) y Windows 11.
for %%T in (curl.exe tar.exe certutil.exe) do (
  if not exist "%SystemRoot%\System32\%%T" (
    echo Falta %%T en Windows. Plato Offline necesita Windows 10 versión 1803 o más nuevo.
    goto :fail
  )
)

rem 1. Arquitectura y versión de Node.
set "ARCH="
if /i "%PROCESSOR_ARCHITECTURE%"=="AMD64" set "ARCH=x64"
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" set "ARCH=x64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
if /i "%PROCESSOR_ARCHITEW6432%"=="ARM64" set "ARCH=arm64"
if not defined ARCH (
  echo Esta computadora es de 32 bits. Plato Offline necesita Windows de 64 bits.
  goto :fail
)
set "NODE_MAJOR="
for /f "usebackq delims=" %%V in ("%RECREO_ROOT%\.nvmrc") do if not defined NODE_MAJOR set "NODE_MAJOR=%%V"
set "NODE_MAJOR=%NODE_MAJOR:v=%"
set "NODE_MAJOR=%NODE_MAJOR: =%"
set "DIST=https://nodejs.org/dist/latest-v%NODE_MAJOR%.x"
set "DL=%PORTABLE%\downloads"
if not exist "%DL%" mkdir "%DL%"

echo Buscando la versión más reciente de Node %NODE_MAJOR% para Windows %ARCH%…
"%SystemRoot%\System32\curl.exe" -fsSL --retry 3 -o "%DL%\SHASUMS256.txt" "%DIST%/SHASUMS256.txt"
if errorlevel 1 (
  if exist "%PORTABLE%\node\node.exe" (
    echo Aviso: no hay internet o nodejs.org no respondió. Sigo con el Node que ya está en la carpeta.
    goto :pnpm
  )
  echo No pude descargar la lista de versiones de nodejs.org. Revisa la conexión a internet.
  goto :fail
)
set "NODE_SHA="
set "NODE_ZIP="
for /f "tokens=1,2" %%A in ('findstr /c:"-win-%ARCH%.zip" "%DL%\SHASUMS256.txt"') do if not defined NODE_ZIP (
  set "NODE_SHA=%%A"
  set "NODE_ZIP=%%B"
)
if not defined NODE_ZIP (
  echo No encontré Node %NODE_MAJOR% para Windows %ARCH% en nodejs.org.
  goto :fail
)
set "NODE_NAME=%NODE_ZIP:.zip=%"

set "INSTALLED="
if exist "%PORTABLE%\node\recreo-version.txt" set /p INSTALLED=<"%PORTABLE%\node\recreo-version.txt"
if exist "%PORTABLE%\node\node.exe" if "%INSTALLED%"=="%NODE_NAME%" (
  echo %NODE_NAME% ya está en la carpeta.
  goto :pnpm
)

rem 2. Descargar y comprobar el SHA-256 antes de usarlo.
echo Descargando %NODE_ZIP%…
"%SystemRoot%\System32\curl.exe" -fL --retry 3 -o "%DL%\%NODE_ZIP%" "%DIST%/%NODE_ZIP%"
if errorlevel 1 (
  echo No se pudo descargar Node.
  goto :fail
)
set "GOT="
for /f "skip=1 delims=" %%H in ('%SystemRoot%\System32\certutil.exe -hashfile "%DL%\%NODE_ZIP%" SHA256') do if not defined GOT set "GOT=%%H"
if not defined GOT goto :badhash
set "GOT=%GOT: =%"
if /i not "%GOT%"=="%NODE_SHA%" goto :badhash
echo SHA-256 correcto.

if exist "%PORTABLE%\node" rmdir /s /q "%PORTABLE%\node"
if exist "%PORTABLE%\%NODE_NAME%" rmdir /s /q "%PORTABLE%\%NODE_NAME%"
"%SystemRoot%\System32\tar.exe" -xf "%DL%\%NODE_ZIP%" -C "%PORTABLE%"
if errorlevel 1 (
  echo No se pudo descomprimir Node.
  goto :fail
)
ren "%PORTABLE%\%NODE_NAME%" node
>"%PORTABLE%\node\recreo-version.txt" echo %NODE_NAME%
del /q "%DL%\%NODE_ZIP%"

:pnpm
if not exist "%PORTABLE%\node\node.exe" (
  echo No encontré Node en "%PORTABLE%\node".
  goto :fail
)
for /f "delims=" %%V in ('node -p "parseInt(process.versions.node)"') do set "ACTIVE_MAJOR=%%V"
if not "%ACTIVE_MAJOR%"=="%NODE_MAJOR%" (
  echo Se esperaba Node %NODE_MAJOR% y está %ACTIVE_MAJOR%.
  goto :fail
)
for /f "delims=" %%V in ('node -v') do echo Node %%V listo.

rem 3. pnpm con corepack. Los accesos directos quedan dentro de .portable\node, no en el sistema.
call corepack enable pnpm
if errorlevel 1 (
  echo No se pudo activar pnpm con corepack.
  goto :fail
)
for /f "delims=" %%V in ('pnpm --version') do echo pnpm %%V listo.

rem 4. Dependencias y compilación. --frozen-lockfile instala exactamente lo de pnpm-lock.yaml.
call pnpm install --frozen-lockfile
if errorlevel 1 (
  echo Falló pnpm install.
  goto :fail
)
call pnpm build
if errorlevel 1 (
  echo Falló pnpm build.
  goto :fail
)

echo.
echo Listo. Para jugar: doble clic en scripts\windows-start.cmd
echo La guía completa está en docs\INSTALAR-WINDOWS.md
pause
exit /b 0

:badhash
echo El SHA-256 del ZIP de Node no coincide con el de nodejs.org. Lo borré; vuelve a intentarlo.
del /q "%DL%\%NODE_ZIP%" 2>nul
goto :fail

:fail
echo.
echo La instalación no terminó. Copia las últimas 20 líneas de esta ventana para revisarlo.
pause
exit /b 1
