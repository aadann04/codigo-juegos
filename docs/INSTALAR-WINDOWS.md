# Instalar Plato Offline en Windows (modo portátil)

> **Sin probar.** Esta guía y los scripts se escribieron en Linux y todavía no se han corrido en una computadora con Windows. La prueba está en «Lo que te toca a ti» de [`PENDIENTES.md`](PENDIENTES.md). Si algo falla, copia las últimas 20 líneas de la ventana.

La app se llama **Plato Offline**; el repositorio privado en GitHub se llama **codigo-juegos**.

**Modo portátil:** no se instala nada en Windows. Nada de winget, instaladores ni permisos de administrador, y tampoco cambios al PATH, al registro o a la configuración de energía. Todo vive dentro de la carpeta de Plato Offline, y borrarla deja Windows como estaba. La única excepción es el permiso del firewall: está explicado en el paso 5.

**Necesitas:** Windows 10 (versión 1803 o más nuevo) u 11, de 64 bits, e internet la primera vez.

## 1. Descargar el ZIP

1. En el navegador, entra a GitHub con la cuenta que tiene acceso al repo privado.
2. Abre `https://github.com/aadann04/codigo-juegos`.
3. Toca el botón verde **Code** y luego **Download ZIP**. Se descarga `codigo-juegos-main.zip`.

## 2. Desbloquear el ZIP

Windows marca lo que viene de internet, y sin desbloquearlo pide confirmación con cada script.

1. Clic derecho sobre el ZIP › **Propiedades**.
2. En la pestaña **General**, abajo, marca **Desbloquear** y toca **Aceptar**.

Si no aparece la casilla, el archivo ya está desbloqueado.

## 3. Descomprimir en una carpeta corta

1. Clic derecho sobre el ZIP › **Extraer todo…**
2. Como destino escribe `C:\Users\<tu usuario>\` y toca **Extraer**.
3. Cambia el nombre de la carpeta `codigo-juegos-main` a **`plato-offline`**.

Debe quedar así: `C:\Users\<tu usuario>\plato-offline\package.json`.

**Fuera de OneDrive.** No la pongas en Escritorio ni en Documentos si esas carpetas se sincronizan con OneDrive: OneDrive pelea con los miles de archivos de `node_modules`. La ruta corta también evita el límite de 260 caracteres de Windows.

## 4. Instalar: `windows-setup.cmd`

Abre la carpeta `plato-offline\scripts` y haz **doble clic** en `windows-setup.cmd`. Se abre una ventana negra que:

1. Descarga el ZIP oficial de **Node 24** (la versión de `.nvmrc`) desde nodejs.org a `plato-offline\.portable\node`.
2. Comprueba su **SHA-256** contra la lista oficial `SHASUMS256.txt`. Si no coincide, lo borra y se detiene.
3. Activa **pnpm** con el corepack de ese Node, en la versión que fija `package.json`.
4. Instala las dependencias y compila la interfaz.

Tarda unos minutos. Termina con «Listo. Para jugar: …». Se puede volver a correr cuando quieras.

Si aparece «Windows protegió su PC», el ZIP no se desbloqueó: toca **Más información › Ejecutar de todas formas**, o borra la carpeta y repite desde el paso 2.

Todo lo que descarga queda dentro de `plato-offline\.portable\`:

| Carpeta | Qué guarda |
| --- | --- |
| `node` | Node 24 oficial, con corepack y los accesos de pnpm |
| `corepack` | La copia de pnpm (`COREPACK_HOME`) |
| `pnpm-store`, `pnpm-cache`, `pnpm-state` | Almacén, caché y estado de pnpm |
| `downloads` | Descargas temporales |

Esas rutas solo valen dentro de la ventana del script. El PATH de Windows no cambia.

## 5. Jugar: `windows-start.cmd`

Doble clic en `plato-offline\scripts\windows-start.cmd`. Cada vez que arranca:

1. Usa el Node de `.portable\node`.
2. Muestra la dirección para los celulares y el QR, en la ventana y en el navegador.
3. Abre `http://localhost:8080/host` en tu navegador.
4. Evita que Windows se suspenda o apague la pantalla **solo mientras está abierta**: le avisa a Windows que el sistema y la pantalla están en uso, como `caffeinate` en la Mac (la pantalla es la pantalla principal del juego). Al cerrar la ventana, Windows vuelve a lo normal. Si Windows no lo acepta, la ventana dice «Aviso: Windows no aceptó evitar la suspensión».

Para detenerlo: **Control + C** y luego **S** cuando pregunte «¿Desea terminar el trabajo por lotes?». También puedes cerrar la ventana.

### El aviso del firewall

La primera vez, Windows muestra «Firewall de Windows Defender bloqueó algunas características de esta aplicación» para **Node.js JavaScript Runtime**.

1. Marca **Redes privadas**. Deja **Redes públicas** sin marcar.
2. Toca **Permitir acceso**. Si tu cuenta no es de administrador, Windows pide la contraseña de quien lo sea: es lo único de toda la guía que la pide.

**Por qué hace falta:** el firewall bloquea las conexiones que llegan de otros aparatos. Sin este permiso, Plato Offline funciona en esta computadora pero **los celulares no pueden entrar**: la página se queda cargando.

**Si la red de tu casa está como «pública»:** el permiso para redes privadas no cuenta en ella. Cámbiala a privada, solo si es tu red de confianza:

- Windows 11: Configuración › Red e Internet › Wi-Fi › toca el nombre de tu red › **Tipo de perfil de red: Red privada**.
- Windows 10: Configuración › Red e Internet › Wi-Fi › toca el nombre de tu red › **Perfil de red: Privado**.

En la escuela o en otra red que no es tuya, no marques «Redes públicas». Mejor usa el hotspot de tu celular o un router de viaje, y marca esa red como privada.

**Si tocaste «Cancelar» por error:** Windows guarda una regla que bloquea a Node. Para corregirla: Panel de control › Sistema y seguridad › Firewall de Windows Defender › **Permitir una aplicación o una característica a través del Firewall de Windows Defender** › **Cambiar la configuración** › busca **Node.js JavaScript Runtime** y marca la casilla **Privada**.

## Jugar con el router portátil

Para jugar donde la red no sirve (o no deja que los aparatos se vean), la computadora y los celulares se conectan a la Wi-Fi de un router portátil, aunque ese router **no tenga internet**.

- **Instala antes, con internet.** `windows-setup.cmd` descarga Node y las dependencias. `windows-start.cmd` no descarga nada: arranca igual sin internet.
- **No hace falta abrir puertos.** Todo pasa dentro de la red del router: la computadora y los celulares se hablan directo, en el puerto 8080.
- **Desactiva el aislamiento de clientes** en el router (se llama «AP isolation», «client isolation», «aislamiento de AP» o parecido; está en los ajustes de Wi-Fi del router, desde su página o su app). Si está activado, los celulares se quedan cargando aunque estén en la misma red.
- **No uses la red de invitados** del router: casi siempre aísla a los aparatos entre sí.
- **Android:** al conectarse puede avisar «La red no tiene acceso a internet». Elige **Mantener conexión** (o «Sí», «Conectar de todos modos»). Si aun así la página no carga, **apaga los datos móviles**: algunos Android mandan todo por datos cuando la Wi-Fi no tiene internet.
- **iPhone:** si la página no carga, **apaga los datos celulares** (Ajustes › Celular) y vuelve a escanear el QR.
- **Varias redes a la vez:** si la computadora está en la Wi-Fi del router y además conectada por cable a otra red, el QR usa la **Wi-Fi**. Debajo del QR aparece un botón por cada red con el nombre de su adaptador (por ejemplo «Wi-Fi (en0)» o «Ethernet»); un toque cambia el QR a esa red.
- **Sin internet todo sigue igual:** los juegos, los dibujos y las letras vienen en la propia app; ni la computadora ni los celulares piden nada afuera.
- **La primera vez, permite las conexiones entrantes** en el firewall (ver «El aviso del firewall»). Al conectarte por primera vez al router, si Windows pregunta si quieres que la computadora sea detectable en esa red, elige **Sí**, o márcala como **red privada** como dice esa sección: con la red como pública, el permiso no cuenta y los celulares no entran.

## Acceso directo (opcional)

Clic derecho sobre `windows-start.cmd` › **Mostrar más opciones** (en Windows 11) › **Enviar a › Escritorio (crear acceso directo)**. Ese acceso directo queda fuera de la carpeta. Si un día borras Plato Offline, bórralo también.

## Actualizar

No hay `git pull`: se baja el ZIP nuevo y se conservan los datos.

1. Cierra Plato Offline.
2. Cambia el nombre de la carpeta `plato-offline` a `plato-offline-viejo`.
3. Repite los pasos 1 a 3 con el ZIP nuevo, para que la carpeta nueva quede otra vez en `C:\Users\<tu usuario>\plato-offline`. Con la misma ruta, el permiso del firewall sigue sirviendo.
4. **Copia la carpeta `data`** de `plato-offline-viejo` a `plato-offline`. Ahí están los jugadores, los permisos y las partidas. Sin ella, Plato Offline empieza vacío.
5. Corre otra vez `windows-setup.cmd` y luego `windows-start.cmd`.
6. Si todo está bien, borra `plato-offline-viejo`.

## Quitar Plato Offline

1. Cierra Plato Offline.
2. Borra la carpeta `plato-offline`. Con ella se van Node, pnpm, las dependencias y los datos.
3. Si hiciste el acceso directo, bórralo.
4. Quita la regla del firewall: Panel de control › Sistema y seguridad › Firewall de Windows Defender › **Configuración avanzada** › **Reglas de entrada**. Busca las reglas **Node.js JavaScript Runtime** cuya columna **Programa** termina en `plato-offline\.portable\node\node.exe`. Clic derecho › **Eliminar**. Pide permiso de administrador.

Con eso Windows queda como estaba.

## Cosas a tener en cuenta

- **Conectada a la corriente y con la tapa abierta.** Plato Offline evita la suspensión por inactividad, pero no cambia lo que hace la laptop al cerrar la tapa.
- **Misma red.** La computadora y los celulares deben estar en el mismo Wi-Fi.
- **Los datos viven en esta computadora**, en `plato-offline\data\recreo.db`. No se suben a ningún lado.
- **Nunca copies `node_modules` ni `.portable`** desde otra computadora: cada una instala lo suyo.
- **Antivirus.** La primera instalación puede ir lenta mientras Windows Defender revisa los archivos nuevos.

## Si algo falla

| Mensaje | Qué hacer |
| --- | --- |
| «Falta la instalación» | Corre `windows-setup.cmd` |
| «Falta curl.exe» (o tar.exe o certutil.exe) | Windows es anterior a 10 versión 1803; actualízalo |
| «Esta computadora es de 32 bits» | Plato Offline necesita Windows de 64 bits |
| «El SHA-256… no coincide» | La descarga llegó dañada; vuelve a correr `windows-setup.cmd` |
| «Windows protegió su PC» | El ZIP no se desbloqueó: ve al paso 2 |
| La dirección empieza con `172.` y los celulares no entran | Puede ser un adaptador virtual (WSL, VirtualBox); revisa tu IP de Wi-Fi con `ipconfig` y anótala en el reporte |
| Los celulares no cargan la página | Revisa el permiso del firewall, que la red sea privada y que estén en el mismo Wi-Fi |
| «Aviso: no pude evitar la suspensión» | Plato Offline funciona igual; mueve el mouse de vez en cuando |
