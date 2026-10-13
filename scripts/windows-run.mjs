// Arranque en Windows; lo llama scripts\windows-start.cmd con el Node portátil.
//   1. Evita que Windows se duerma solo o apague la pantalla mientras corre (como caffeinate -di en la Mac).
//   2. Arranca el servidor con el QR también en la terminal.
//   3. Abre /host en el navegador predeterminado.
// No toca la configuración de energía: pide «sistema en uso» con SetThreadExecutionState desde un
// PowerShell hijo. El pedido vale mientras ese hijo vive, y el hijo termina cuando se cierra su entrada,
// es decir, cuando Node termina (Control + C o cerrar la ventana). Al salir, Windows vuelve a lo normal.
import { spawn } from 'node:child_process'

const PORT = process.env.PORT ?? '8080'

// ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED: no se suspende ni se apaga la pantalla (la pantalla
// principal), como caffeinate -di en la Mac. El número va como [uint32]: escrito solo, PowerShell lo lee como un
// Int32 negativo, la llamada fallaba y el hijo seguía sin avisar; con 'Stop', cualquier error termina con código 1
// y sale el aviso (A-13).
const KEEP_AWAKE = [
  "$ErrorActionPreference = 'Stop'",
  "Add-Type -Namespace Recreo -Name Energia -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);'",
  "if ([Recreo.Energia]::SetThreadExecutionState([uint32]'0x80000003') -eq 0) { exit 1 }",
  '[Console]::In.ReadToEnd() | Out-Null',
].join('; ')

const awake = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', KEEP_AWAKE], {
  stdio: ['pipe', 'ignore', 'ignore'],
  windowsHide: true,
})
awake.on('error', () => console.log('Aviso: no pude evitar la suspensión. Mueve el mouse de vez en cuando para que no se duerma.'))
awake.on('exit', (code) => {
  if (code) console.log('Aviso: Windows no aceptó evitar la suspensión. Mueve el mouse de vez en cuando.')
})

process.env.RECREO_QR_TERMINAL = '1'
// Cuando este import termina, el servidor ya está escuchando.
await import('../apps/server/src/index.ts')

console.log('Si Windows pregunta si Node.js puede comunicarse en redes, marca «Redes privadas» y elige «Permitir».')
console.log('Para detener Plato Offline: Control + C, o cierra esta ventana.')

if (process.env.RECREO_NO_BROWSER !== '1') {
  // explorer.exe abre la dirección en el navegador predeterminado, con el entorno normal del usuario.
  const browser = spawn('explorer.exe', [`http://localhost:${PORT}/host`], { stdio: 'ignore', detached: true })
  browser.on('error', () => console.log(`Abre a mano en el navegador: http://localhost:${PORT}/host`))
  browser.unref()
}
