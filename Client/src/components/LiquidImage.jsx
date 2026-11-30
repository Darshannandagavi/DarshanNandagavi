import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uMouse;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float dist = distance(uv, uMouse);
    float ripple = sin(dist * 18.0 - uTime * 5.0) * exp(-dist * 3.5);
    float wave = sin(uv.y * 12.0 + uTime * 3.2) * 0.012 + ripple * 0.028;

    vec2 distortedUv = uv + vec2(wave, wave * 0.65) * uHover;
    float rgbShift = 0.008 * uHover * (0.4 + abs(ripple) * 1.4);

    float r = texture2D(uTexture, distortedUv + vec2(rgbShift, 0.0)).r;
    float g = texture2D(uTexture, distortedUv).g;
    float b = texture2D(uTexture, distortedUv - vec2(rgbShift, 0.0)).b;
    float a = texture2D(uTexture, distortedUv).a;

    gl_FragColor = vec4(r, g, b, a);
  }
`

export default function LiquidImage({
  src,
  alt,
  className = '',
  onError,
}) {
  const containerRef = useRef(null)
  const cleanupRef = useRef(null)
  const mouseRef = useRef({ x: 0.5, y: 0.5 })
  const targetHoverRef = useRef(0)

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
    }
  }, [])

  const startShader = () => {
    if (cleanupRef.current) {
      targetHoverRef.current = 1
      return
    }
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(hover: hover)').matches
    ) {
      return
    }

    const container = containerRef.current
    if (!container) return
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return

    let disposed = false
    let rafId = 0
    const clock = new THREE.Clock()

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setSize(width, height)
    renderer.domElement.className = 'liquid-image-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const geometry = new THREE.PlaneGeometry(2, 2)

    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')

    let material = null
    let mesh = null
    let loadedTexture = null

    targetHoverRef.current = 1

    loader.load(
      src,
      (texture) => {
        if (disposed) {
          texture.dispose()
          return
        }
        loadedTexture = texture
        texture.minFilter = THREE.LinearFilter
        texture.magFilter = THREE.LinearFilter

        material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          uniforms: {
            uTexture: { value: texture },
            uTime: { value: 0 },
            uHover: { value: 0 },
            uMouse: { value: new THREE.Vector2(mouseRef.current.x, mouseRef.current.y) },
          },
        })

        mesh = new THREE.Mesh(geometry, material)
        scene.add(mesh)
        container.appendChild(renderer.domElement)

        const renderLoop = () => {
          if (disposed) return
          const dt = clock.getDelta()
          material.uniforms.uTime.value += dt
          material.uniforms.uHover.value = THREE.MathUtils.lerp(
            material.uniforms.uHover.value,
            targetHoverRef.current,
            Math.min(1, dt * 8),
          )
          material.uniforms.uMouse.value.lerp(
            new THREE.Vector2(mouseRef.current.x, mouseRef.current.y),
            Math.min(1, dt * 10),
          )

          renderer.render(scene, camera)

          if (targetHoverRef.current === 0 && material.uniforms.uHover.value < 0.01) {
            cleanupRef.current?.()
            return
          }
          rafId = window.requestAnimationFrame(renderLoop)
        }
        rafId = window.requestAnimationFrame(renderLoop)
      },
      undefined,
      () => {
        cleanupRef.current?.()
      },
    )

    cleanupRef.current = () => {
      if (disposed) return
      disposed = true
      window.cancelAnimationFrame(rafId)
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      loadedTexture?.dispose()
      material?.dispose()
      geometry.dispose()
      renderer.dispose()
      cleanupRef.current = null
    }
  }

  const handleMouseMove = (event) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || !rect.width || !rect.height) return
    mouseRef.current.x = (event.clientX - rect.left) / rect.width
    mouseRef.current.y = 1 - (event.clientY - rect.top) / rect.height
  }

  return (
    <div
      ref={containerRef}
      className="liquid-image-wrap"
      onMouseEnter={startShader}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetHoverRef.current = 0
      }}
    >
      <img
        src={src}
        alt={alt}
        className={className}
        loading="lazy"
        onError={onError}
      />
    </div>
  )
}
