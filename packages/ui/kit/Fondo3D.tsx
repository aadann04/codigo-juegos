// Fondo de la pantalla principal: degradado animado con ShaderGradient (MIT), lento y de bajo contraste.
// Se carga en diferido y solo en la pantalla principal (three y R3F no entran a la carga del celular).
// Lienzo propio con frameloop="demand": se redibuja a 30 fps, y nada mientras hay partida o la pestaña está oculta.
// Luz '3d': la luz 'env' descargaría mapas HDR de internet, y la app funciona sin conexión.
import { Canvas, useThree } from '@react-three/fiber'
import { ShaderGradient } from '@shadergradient/react'
import { useEffect, useState } from 'react'
import * as THREE from 'three'

const FPS = 30

/** Pide un cuadro cada 1/30 s, salvo durante la partida o con la pestaña oculta. */
function Reloj() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden || document.documentElement.hasAttribute('data-partida')) return
      invalidate()
    }, 1000 / FPS)
    return () => clearInterval(id)
  }, [invalidate])
  return null
}

export default function Fondo3D({ onListo }: { onListo?: () => void }) {
  const [ok] = useState(() => {
    // Lo mismo que hace ShaderGradientCanvas para que sus shaders compilen con esta versión de three.
    const chunk = THREE.ShaderChunk as unknown as Record<string, string>
    chunk.uv2_pars_vertex = ''
    chunk.uv2_vertex = ''
    chunk.uv2_pars_fragment = ''
    chunk.encodings_fragment = ''
    return true
  })
  if (!ok) return null
  return (
    <Canvas
      frameloop="demand"
      dpr={1}
      linear
      flat
      camera={{ fov: 45 }}
      resize={{ offsetSize: true }}
      gl={{ powerPreference: 'low-power', antialias: false }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={() => onListo?.()}
    >
      <Reloj />
      <ShaderGradient
        control="props"
        type="waterPlane"
        animate="on"
        uSpeed={0.06}
        uStrength={1.4}
        uDensity={1.1}
        uFrequency={4}
        uAmplitude={0}
        positionX={0}
        positionY={0}
        positionZ={0}
        rotationX={50}
        rotationY={0}
        rotationZ={-60}
        color1="#151b3a"
        color2="#221a40"
        color3="#0d2634"
        reflection={0.05}
        brightness={0.8}
        lightType="3d"
        grain="off"
        cAzimuthAngle={180}
        cPolarAngle={80}
        cDistance={2.8}
        cameraZoom={9.1}
      />
    </Canvas>
  )
}
