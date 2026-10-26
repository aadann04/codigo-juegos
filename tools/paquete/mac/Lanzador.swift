// Lanzador de «Plato Offline.app». Arranca el servidor con el Node que viene adentro, abre /host en el navegador y se
// queda en el Dock. «Salir» o Comando + Q detienen el servidor limpio; si el servidor se cierra desde la consola
// («Cerrar Plato Offline»), la app también se cierra. Mientras corre, la Mac no se duerme por inactividad (como
// `caffeinate -i`). Los datos van en ~/Library/Application Support/Plato Offline; no toca nada más del sistema.
// Se compila en Actions con `tools/paquete/mac/terminar.sh`.
import AppKit

let puerto = 8080
let urlConsola = URL(string: "http://localhost:\(puerto)/host")!

@MainActor
final class Lanzador: NSObject, NSApplicationDelegate {
  private var servidor: Process?
  private var actividad: NSObjectProtocol?
  private var bitacora: FileHandle?
  private var ultimas = ""
  private var listo = false
  private var saliendo = false
  private var rutaBitacora = ""

  func applicationDidFinishLaunching(_ aviso: Notification) {
    armarMenu()
    let fm = FileManager.default
    guard let recursos = Bundle.main.resourceURL else { return fallar("No encontré los archivos de la app.") }
    let soporte = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    let datos = soporte.appendingPathComponent("Plato Offline", isDirectory: true)
    do {
      try fm.createDirectory(at: datos, withIntermediateDirectories: true)
    } catch {
      return fallar("No pude crear la carpeta de datos: \(datos.path)")
    }
    let registro = datos.appendingPathComponent("servidor.log")
    rutaBitacora = registro.path
    fm.createFile(atPath: registro.path, contents: nil)
    bitacora = try? FileHandle(forWritingTo: registro)

    let p = Process()
    p.executableURL = recursos.appendingPathComponent("node/bin/node")
    p.arguments = ["--enable-source-maps", recursos.appendingPathComponent("servidor/servidor.mjs").path]
    p.currentDirectoryURL = datos
    var env = ProcessInfo.processInfo.environment
    env["PORT"] = String(puerto)
    env["RECREO_DATOS"] = datos.path
    env["RECREO_DB"] = datos.appendingPathComponent("recreo.db").path
    env["RECREO_REPORTES"] = datos.appendingPathComponent("reportes").path
    env["RECREO_WEB"] = recursos.appendingPathComponent("web").path
    env["NODE_ENV"] = "production"
    p.environment = env
    let tubo = Pipe()
    p.standardOutput = tubo
    p.standardError = tubo
    tubo.fileHandleForReading.readabilityHandler = { [weak self] h in
      let d = h.availableData
      if d.isEmpty { h.readabilityHandler = nil; return }
      DispatchQueue.main.async { self?.recibio(d) }
    }
    p.terminationHandler = { [weak self] proc in
      let codigo = proc.terminationStatus
      DispatchQueue.main.async { self?.terminoServidor(codigo) }
    }
    do {
      try p.run()
    } catch {
      return fallar("No pude arrancar el servidor: \(error.localizedDescription)")
    }
    servidor = p
    actividad = ProcessInfo.processInfo.beginActivity(options: [.idleSystemSleepDisabled], reason: "Plato Offline atiende a los celulares")
  }

  private func recibio(_ d: Data) {
    bitacora?.write(d)
    guard let texto = String(data: d, encoding: .utf8) else { return }
    ultimas = String((ultimas + texto).suffix(4000))
    if !listo && ultimas.contains("escuchando en el puerto") {
      listo = true
      NSWorkspace.shared.open(urlConsola)
    }
  }

  private func terminoServidor(_ codigo: Int32) {
    if let a = actividad {
      ProcessInfo.processInfo.endActivity(a)
      actividad = nil
    }
    try? bitacora?.close()
    bitacora = nil
    // Si la app ya se está cerrando, `applicationShouldTerminate` termina el trámite.
    if saliendo { return }
    saliendo = true
    if codigo != 0 {
      let ocupado = ultimas.contains("ya está ocupado")
      avisar(
        ocupado ? "El puerto \(puerto) está ocupado" : "Plato Offline se detuvo",
        ocupado
          ? "Parece que Plato Offline ya está abierto desde la terminal o desde otra copia de la app. Ciérralo ahí y vuelve a abrir esta."
          : "El servidor terminó con un error. Lo último que escribió:\n\n\(ultimas.suffix(600))\n\nRegistro completo: \(rutaBitacora)"
      )
    }
    NSApp.terminate(nil)
  }

  // Si ya estaba abierta y la vuelves a abrir (Dock, Launchpad o doble clic), solo abre /host otra vez.
  func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
    if listo { NSWorkspace.shared.open(urlConsola) }
    return false
  }

  func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
    let menu = NSMenu()
    menu.addItem(NSMenuItem(title: "Abrir la consola", action: #selector(abrirConsola), keyEquivalent: ""))
    return menu
  }

  // Comando + Q, «Salir» del menú o del Dock, o apagar la Mac: detiene el servidor con SIGTERM (escribe su reporte y
  // cierra la base) y espera hasta 5 s.
  func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
    guard let p = servidor, p.isRunning else { return .terminateNow }
    saliendo = true
    p.terminate()
    let pid = p.processIdentifier
    DispatchQueue.global().async {
      let limite = Date().addingTimeInterval(5)
      while p.isRunning && Date() < limite { usleep(50_000) }
      if p.isRunning { kill(pid, SIGKILL) }
      DispatchQueue.main.async { NSApp.reply(toApplicationShouldTerminate: true) }
    }
    return .terminateLater
  }

  @objc func abrirConsola() {
    if listo { NSWorkspace.shared.open(urlConsola) }
  }

  private func armarMenu() {
    let barra = NSMenu()
    let itemApp = NSMenuItem()
    barra.addItem(itemApp)
    let menuApp = NSMenu()
    menuApp.addItem(NSMenuItem(title: "Abrir la consola", action: #selector(abrirConsola), keyEquivalent: "o"))
    menuApp.addItem(NSMenuItem.separator())
    menuApp.addItem(NSMenuItem(title: "Salir de Plato Offline", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
    itemApp.submenu = menuApp
    NSApp.mainMenu = barra
  }

  private func avisar(_ titulo: String, _ texto: String) {
    NSApp.activate(ignoringOtherApps: true)
    let alerta = NSAlert()
    alerta.messageText = titulo
    alerta.informativeText = texto
    alerta.addButton(withTitle: "Aceptar")
    alerta.runModal()
  }

  private func fallar(_ texto: String) {
    saliendo = true
    avisar("Plato Offline no pudo abrir", texto)
    NSApp.terminate(nil)
  }
}

@main
struct Principal {
  @MainActor static func main() {
    let app = NSApplication.shared
    let lanzador = Lanzador()
    app.delegate = lanzador
    app.setActivationPolicy(.regular)
    app.run()
  }
}
