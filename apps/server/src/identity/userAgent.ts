// «iPhone · Safari» a partir del User-Agent, solo para que el anfitrión reconozca el dispositivo.

export function describeUserAgent(ua: string | undefined): string {
  if (!ua) return 'Dispositivo'
  let device = 'Computadora'
  if (/iPhone/.test(ua)) device = 'iPhone'
  else if (/iPad/.test(ua)) device = 'iPad'
  else if (/Android/.test(ua)) device = /Mobile/.test(ua) ? 'Android' : 'Tableta Android'
  else if (/Macintosh/.test(ua)) device = 'Mac'
  else if (/Windows/.test(ua)) device = 'Windows'
  else if (/Linux/.test(ua)) device = 'Linux'

  let browser = 'Navegador'
  if (/EdgA?\//.test(ua)) browser = 'Edge'
  else if (/SamsungBrowser\//.test(ua)) browser = 'Samsung Internet'
  else if (/OPR\//.test(ua)) browser = 'Opera'
  else if (/(Firefox|FxiOS)\//.test(ua)) browser = 'Firefox'
  else if (/(Chrome|CriOS)\//.test(ua)) browser = 'Chrome'
  else if (/Safari\//.test(ua)) browser = 'Safari'
  else if (/node|socket\.io|undici/i.test(ua)) browser = 'Simulador'

  return `${device} · ${browser}`
}
