// La dirección que usa el QR. Por omisión la de la Wi-Fi; el anfitrión puede cambiarla a otra (cable, otra red)
// desde la pantalla principal. Las interfaces se revisan cada 5 s: conectar el router portátil después de arrancar
// también aparece, y si la dirección elegida desaparece se vuelve a la primera.
import type { LanAddress } from '@recreo/engine'
import QRCode from 'qrcode'

export interface DireccionesOpts {
  port: number
  /** Lista de direcciones de la máquina (en pruebas, una fija). */
  list: () => LanAddress[]
  /** RECREO_HOST_IP: fuerza esta dirección y no se puede cambiar. */
  forced?: string | undefined
}

export class Direcciones {
  addresses: LanAddress[] = []
  chosen: string | null = null
  qrSvg = ''
  private manual: string | null = null
  private timer: ReturnType<typeof setInterval> | null = null

  private readonly opts: DireccionesOpts

  constructor(opts: DireccionesOpts) {
    this.opts = opts
  }

  get url(): string {
    return `http://${this.chosen ?? 'localhost'}:${this.opts.port}/play`
  }

  /** Vuelve a leer las interfaces. Devuelve true si cambió algo que se ve en la pantalla principal. */
  async refresh(): Promise<boolean> {
    const list = this.opts.forced ? [{ address: this.opts.forced, adapter: 'RECREO_HOST_IP', kind: 'otra' as const }] : this.opts.list()
    const keep = this.manual && list.some((a) => a.address === this.manual) ? this.manual : null
    const chosen = keep ?? list[0]?.address ?? null
    const changed = chosen !== this.chosen || JSON.stringify(list) !== JSON.stringify(this.addresses) || !this.qrSvg
    this.addresses = list
    if (chosen !== this.chosen || !this.qrSvg) {
      this.chosen = chosen
      this.qrSvg = await QRCode.toString(this.url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
    }
    return changed
  }

  /** El anfitrión escoge otra dirección de la lista. */
  async choose(address: string): Promise<boolean> {
    if (!this.addresses.some((a) => a.address === address)) return false
    this.manual = address
    await this.refresh()
    return true
  }

  watch(onChange: () => void, everyMs = 5000): void {
    this.timer = setInterval(() => {
      void this.refresh().then((c) => c && onChange())
    }, everyMs)
    this.timer.unref()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
  }
}
