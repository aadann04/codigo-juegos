# Instalar Plato Offline en la Mac

La app se llama **Plato Offline**; el repositorio privado en GitHub se llama **codigo-juegos**. En la Mac se clona en `~/codigo-juegos`, sin espacios en la ruta.

Todo se hace una sola vez. Después, jugar es un clic.

## 1. Herramientas básicas

Abre la app **Terminal** y corre:

```sh
xcode-select --install
```

Instala git y otras herramientas de Apple. Si dice que ya están instaladas, sigue.

## 2. Homebrew y gh (para clonar el repo privado)

Instala Homebrew siguiendo las instrucciones de [brew.sh](https://brew.sh); pide la contraseña de la Mac. Luego:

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
2. Trae cambios con `git pull`; si hubo, reinstala y recompila.
3. Arranca el servidor con `caffeinate -i`, para que la Mac no se duerma.
4. Muestra la dirección para los celulares y abre `http://localhost:8080/host`.

Para detenerlo: **Control + C** en la Terminal.

**La primera vez**, macOS pregunta si **node** puede aceptar conexiones entrantes. Elige **Permitir**; si no, los celulares no podrán entrar. Si lo rechazaste por error: Ajustes del Sistema › Red › Firewall › Opciones, y cambia **node** a «Permitir conexiones entrantes».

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

- **Tapa abierta.** `caffeinate` evita que la Mac se duerma por inactividad, pero con la tapa cerrada y sin cargador se duerme de todos modos.
- **Misma red.** La Mac y los celulares deben estar en el mismo Wi-Fi. Si la red de la escuela aísla dispositivos (los celulares se quedan cargando), usa un router de viaje o el hotspot de un celular.
- **Los datos viven en la Mac**, en `~/codigo-juegos/data/recreo.db`. No se suben a GitHub.
- **Nunca copies `node_modules`** desde otra máquina: la Mac siempre instala lo suyo (los binarios de Linux no sirven en la Mac).

## Si algo falla

| Mensaje | Qué hacer |
| --- | --- |
| «No encontré nvm» o «No está instalado el Node que pide .nvmrc» | Corre `~/codigo-juegos/scripts/mac-setup.sh` |
| «No encontré pnpm» | Corre `~/codigo-juegos/scripts/mac-setup.sh` |
| «Falta git» | Corre `xcode-select --install` |
| Los celulares no cargan la página | Revisa el permiso del firewall y que estén en el mismo Wi-Fi |
| «Aviso: no se pudo actualizar» | Hay cambios locales o no hay internet; Plato Offline arranca con la versión que ya tiene |
