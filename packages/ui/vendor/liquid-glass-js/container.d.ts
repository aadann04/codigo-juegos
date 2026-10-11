// Tipos mínimos de la parte de liquid-glass-js que usa el proyecto.
export declare class Container {
  constructor(options?: { borderRadius?: number; type?: 'rounded' | 'circle' | 'pill'; tintOpacity?: number })
  element: HTMLDivElement
  canvas: HTMLCanvasElement
  gl_refs: { gl?: WebGLRenderingContext }
  render?: () => void
  updateSizeFromDOM(): void
  static instances: Container[]
  static pageSnapshot: HTMLCanvasElement | null
}
