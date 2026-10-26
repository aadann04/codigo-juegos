# Instalar Plato Offline en la Mac

La app se llama **Plato Offline**; el repositorio privado en GitHub se llama **codigo-juegos**. En la Mac se clona en `~/codigo-juegos`, sin espacios en la ruta.

Todo se hace una sola vez. Después, jugar es un clic.

> **Desde el 25 de octubre de 2026 hay otra forma: «Plato Offline.app»**, que trae su propio Node y se instala arrastrándola a Aplicaciones, sin Homebrew, nvm, Xcode ni Terminal. Sus pasos están en `docs/PRUEBAS-REALES.md` › «Prueba M». Esta guía se queda como plan B hasta que la .app pase su prueba real en la Mac, y después solo para desarrollo.

## 1. Herramientas básicas

Abre la app **Terminal** y corre:

```sh
xcode-select --install
```

Instala git y otras herramientas de Apple. Si dice que ya están instaladas, sigue.

## 2. Homebrew y gh (para clonar el repo privado)

Instala Homebrew siguiendo las instrucciones de [brew.sh](https://brew.sh); pide la contraseña de la Mac. **Necesitas una cuenta de administrador** (Ajustes del Sistema › Usuarios y grupos): con una cuenta estándar, Homebrew se detiene con «Need sudo access».

Al terminar, Homebrew muestra unos «Next steps». **Cierra la ventana de Terminal y abre otra**: en la misma ventana, `brew` todavía no existe y sale `zsh: command not found: brew`. En la ventana nueva:

```sh
brew install gh
gh auth login
```

En `gh auth login` elige **GitHub.com**, **HTTPS** y **Login with a web browser**, y acepta que configure git.

## 3. Clonar el repo

```sh
gh repo clone aadann04/codigo-juegos ~/codigo-juegos
```

## 4. Instalar Node, pnpm y dependencias

```sh
~/codigo-juegos/scripts/mac-setup.sh
```

El script:

1. Instala **nvm** si no está (agrega unas líneas a `~/.zshrc`).
2. Instala **Node 24** con nvm, leyendo `.nvmrc`, y lo deja como predeterminado.
3. Activa **pnpm** con corepack, en la versión que fija `package.json`.
4. Instala las dependencias con `pnpm install --frozen-lockfile` y compila con `pnpm build`.

Se puede volver a correr cuando quieras; no rompe nada.

## 5. Arrancar Plato Offline

```sh
~/codigo-juegos/scripts/mac-start.sh
```

Cada vez que arranca:

1. Carga nvm por su cuenta y usa el Node de `.nvmrc`.
2. Si hay internet, trae cambios con `git pull` y, si hubo, reinstala y recompila. **Sin internet** (por ejemplo, en el router portátil) avisa «no hay internet», se salta este paso y arranca con la versión que ya tiene.
3. Arranca el servidor con `caffeinate -di`, para que la Mac no se duerma ni se apague la pantalla (la pantalla principal también lo pide desde el navegador).
4. Muestra la dirección para los celulares y abre `http://localhost:8080/host`.

Para detenerlo: **Control + C** en la Terminal.

**La primera vez**, macOS pregunta si **node** puede aceptar conexiones entrantes. Elige **Permitir**; si no, los celulares no podrán entrar. Si lo rechazaste por error: Ajustes del Sistema › Red › Firewall › Opciones, y cambia **node** a «Permitir conexiones entrantes».

## Jugar con el router portátil

Para jugar donde la red no sirve (o no deja que los aparatos se vean), la Mac y los celulares se conectan a la Wi-Fi de un router portátil, aunque ese router **no tenga internet**.

- **Instala y actualiza antes, con internet.** `mac-setup.sh` sí necesita internet. Ya instalado, `mac-start.sh` arranca sin internet.
- **No hace falta abrir puertos.** Todo pasa dentro de la red del router: la computadora y los celulares se hablan directo, en el puerto 8080.
- **Desactiva el aislamiento de clientes** en el router (se llama «AP isolation», «client isolation», «aislamiento de AP» o parecido; está en los ajustes de Wi-Fi del router, desde su página o su app). Si está activado, los celulares se quedan cargando aunque estén en la misma red.
- **No uses la red de invitados** del router: casi siempre aísla a los aparatos entre sí.
- **Android:** al conectarse puede avisar «La red no tiene acceso a internet». Elige **Mantener conexión** (o «Sí», «Conectar de todos modos»). Si aun así la página no carga, **apaga los datos móviles**: algunos Android mandan todo por datos cuando la Wi-Fi no tiene internet.
- **iPhone:** si la página no carga, **apaga los datos celulares** (Ajustes › Celular) y vuelve a escanear el QR.
- **Varias redes a la vez:** si la computadora está en la Wi-Fi del router y además conectada por cable a otra red, el QR usa la **Wi-Fi**. Debajo del QR aparece un botón por cada red con el nombre de su adaptador (por ejemplo «Wi-Fi (en0)» o «Ethernet»); un toque cambia el QR a esa red.
- **Sin internet todo sigue igual:** los juegos, los dibujos y las letras vienen en la propia app; ni la computadora ni los celulares piden nada afuera.
- **La primera vez, permite las conexiones entrantes** en el firewall de la Mac: cuando macOS pregunte si **node** puede aceptar conexiones entrantes, elige **Permitir** (ver el paso 5). Si ya lo permitiste en otra red, sirve igual en el router.

## 6. Acceso directo en el Dock

1. Abre **Automator** y elige **Nuevo documento › Aplicación**.
2. Busca la acción **Ejecutar script de shell** y arrástrala.
3. Deja el shell en `/bin/bash` y escribe:

   ```sh
   open -a Terminal "$HOME/codigo-juegos/scripts/mac-start.sh"
   ```

4. Guárdala como **Plato Offline** en la carpeta Aplicaciones y arrástrala al Dock.

Al hacer clic se abre una ventana de Terminal con el servidor; cerrarla lo detiene.

## Cosas a tener en cuenta

- **Tapa abierta.** `caffeinate` evita que la Mac se duerma por inactividad y que se apague la pantalla, pero con la tapa cerrada y sin cargador se duerme de todos modos.
- **Misma red.** La Mac y los celulares deben estar en el mismo Wi-Fi. Si la red de la escuela aísla dispositivos (los celulares se quedan cargando), usa un router de viaje o el hotspot de un celular.
- **Los datos viven en la Mac**, en `~/codigo-juegos/data/recreo.db`. No se suben a GitHub.
- **Nunca copies `node_modules`** desde otra máquina: la Mac siempre instala lo suyo (los binarios de Linux no sirven en la Mac).

## Si algo falla

| Mensaje | Qué hacer |
| --- | --- |
| «No encontré nvm» o «No está instalado el Node que pide .nvmrc» | Corre `~/codigo-juegos/scripts/mac-setup.sh` |
| «No encontré pnpm» | Corre `~/codigo-juegos/scripts/mac-setup.sh` |
| «Falta git» | Corre `xcode-select --install` |
| Los celulares no cargan la página | Revisa el permiso del firewall y que estén en el mismo Wi-Fi. Con el router portátil, ver «Jugar con el router portátil» |
| «Aviso: no hay internet» | Normal en el router portátil: arranca con la versión que ya está en la Mac |
| «Aviso: no se pudo actualizar» | Hay cambios locales o no hay internet; Plato Offline arranca con la versión que ya tiene |
