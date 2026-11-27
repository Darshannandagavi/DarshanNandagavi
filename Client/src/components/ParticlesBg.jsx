import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'

function Particles({ count = 60 }) {
  const meshRef = useRef(null)
  const [color, setColor] = useState('#10a37f')
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10
    }
    return pos
  }, [count])

  useEffect(() => {
    const root = document.documentElement
    const updateColor = () => {
      const currentColor = getComputedStyle(root)
        .getPropertyValue('--theme-primary')
        .trim()
      if (currentColor) setColor(currentColor)
    }

    updateColor()
    const observer = new MutationObserver(updateColor)
    observer.observe(root, { attributes: true, attributeFilter: ['style'] })
    return () => observer.disconnect()
  }, [])

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.02
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.015) * 0.1
    }
  })

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color={color} transparent opacity={0.35} sizeAttenuation />
    </points>
  )
}

export default function ParticlesBg() {
  return (
    <div className="particles-canvas-wrapper">
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }}>
        <Particles />
      </Canvas>
      <style>{`
        .particles-canvas-wrapper {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }
        .particles-canvas-wrapper canvas {
          width: 100% !important;
          height: 100% !important;
        }
      `}</style>
    </div>
  )
}
