@rem Entorno portatil de Plato Offline. Lo llaman windows-setup.cmd y windows-start.cmd.
@rem Todo queda dentro de la carpeta del proyecto, en .portable\, y solo vale para esta ventana:
@rem no cambia el PATH del sistema, ni el registro, ni nada fuera de la carpeta.
@rem   .portable\node          Node oficial (ZIP de nodejs.org), con corepack
@rem   .portable\corepack      cache de corepack (COREPACK_HOME), con pnpm en la version fijada
@rem   .portable\pnpm-store    almacen de pnpm; .portable\pnpm-cache y .portable\pnpm-state
@rem   .portable\downloads     descargas temporales
for %%I in ("%~dp0..") do set "RECREO_ROOT=%%~fI"
set "PORTABLE=%RECREO_ROOT%\.portable"
set "PATH=%PORTABLE%\node;%PATH%"
set "COREPACK_HOME=%PORTABLE%\corepack"
set "COREPACK_ENABLE_DOWNLOAD_PROMPT=0"
set "COREPACK_ENABLE_AUTO_PIN=0"
set "pnpm_config_store_dir=%PORTABLE%\pnpm-store"
set "pnpm_config_cache_dir=%PORTABLE%\pnpm-cache"
set "pnpm_config_state_dir=%PORTABLE%\pnpm-state"
set "npm_config_cache=%PORTABLE%\npm-cache"
set "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1"
