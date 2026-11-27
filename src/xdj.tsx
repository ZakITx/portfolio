import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'

// AlphaTheta XDJ-AZ, simplified from the official product photos.
// Real size: 895 × 504 mm footprint, 133 mm max height (≈ 150 mm here), 206 mm jog wheels, 10.1" 16:10 screen.
// Origin = centre of the footprint on the desk, +z = front (towards the DJ). Metres.
const W = 0.895
const D = 0.504
const FOOT = 0.012
const BODY = 0.065
const TOP = FOOT + BODY
const DECK_X = 0.282 // deck centres; the mixer sits in between (≈ 235 mm wide)

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...extra })
const glow = (color: string, intensity = 1.2) => std(color, { emissive: color, emissiveIntensity: intensity })

const M = {
  body: std('#1c1d20', { roughness: 0.5 }),
  plate: std('#222327', { roughness: 0.5 }),
  line: std('#3a3c42'),
  rubber: std('#2a2b2f', { roughness: 0.9 }),
  platter: std('#101113', { roughness: 0.25, metalness: 0.4 }),
  ring: std('#4a4d55', { roughness: 0.35, metalness: 0.7 }),
  silver: std('#b9bcc2', { roughness: 0.3, metalness: 0.8 }),
  white: std('#e9e9e9'),
  jogScreen: glow('#e8f2ff', 0.9),
  jogRing: glow('#2f8cff', 1.6),
  jogMark: glow('#ff5a3c', 2),
  cue: glow('#ff9a1f', 1.6),
  play: glow('#2ee66b', 1.6),
  orange: glow('#ff9a1f', 1),
  blue: glow('#3b7bff', 1),
  meter: glow('#38e07b', 1.2),
  fxScreen: glow('#9cc3ff', 0.6),
}

const PADS = [
  ['#ff3b4a', '#21d4e8', '#3b6bff', '#a44dff'],
  ['#2ee66b', '#ff8a1f', '#3b8bff', '#ffd21f'],
].map((row) => row.map((c) => glow(c, 0.9)))

type V3 = [number, number, number]

function B({ size, position, material, rotation }: { size: V3; position: V3; material: THREE.Material; rotation?: V3 }) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

function Cyl({ r, h, position, material, segments = 16 }: { r: number; h: number; position: V3; material: THREE.Material; segments?: number }) {
  return (
    <mesh position={position} material={material} castShadow>
      <cylinderGeometry args={[r, r, h, segments]} />
    </mesh>
  )
}

function Knob({ x, z, r = 0.0075, material = M.rubber }: { x: number; z: number; r?: number; material?: THREE.Material }) {
  return (
    <group position={[x, TOP, z]}>
      <Cyl r={r} h={0.014} position={[0, 0.007, 0]} material={material} segments={12} />
      <B size={[0.0015, 0.001, r * 0.8]} position={[0, 0.0145, -r / 2]} material={M.white} />
    </group>
  )
}

// Round button with a lit ring (Play / Cue).
function RingButton({ x, z, material }: { x: number; z: number; material: THREE.Material }) {
  return (
    <group position={[x, TOP, z]}>
      <Cyl r={0.016} h={0.006} position={[0, 0.003, 0]} material={M.rubber} />
      <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} material={material}>
        <torusGeometry args={[0.016, 0.0022, 6, 24]} />
      </mesh>
    </group>
  )
}

function Deck({ x, spinning }: { x: number; spinning: boolean }) {
  const platter = useRef<THREE.Group>(null)
  // 33⅓ rpm ≈ 3.5 rad/s, clockwise seen from above.
  useFrame((_, dt) => {
    if (spinning && platter.current) platter.current.rotation.y -= dt * 3.5
  })
  return (
    <group position={[x, 0, 0]}>
      {/* Jog wheel: fixed outer ring with grip dimples, rotating platter with on-jog display */}
      <group position={[0, TOP, -0.03]}>
        <Cyl r={0.112} h={0.006} position={[0, 0.003, 0]} material={M.ring} segments={40} />
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2
          return <B key={i} size={[0.004, 0.002, 0.006]} position={[Math.cos(a) * 0.107, 0.0065, Math.sin(a) * 0.107]} rotation={[0, -a, 0]} material={M.platter} />
        })}
        <group ref={platter}>
          <Cyl r={0.098} h={0.014} position={[0, 0.009, 0]} material={M.platter} segments={40} />
          <Cyl r={0.034} h={0.002} position={[0, 0.017, 0]} material={M.jogScreen} segments={24} />
          <mesh position={[0, 0.0175, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.jogRing}>
            <torusGeometry args={[0.038, 0.003, 6, 32]} />
          </mesh>
          <B size={[0.004, 0.002, 0.012]} position={[0, 0.0185, -0.025]} material={M.jogMark} />
        </group>
      </group>

      {/* Play / Cue, bottom-left of each deck */}
      <RingButton x={-0.13} z={0.14} material={M.cue} />
      <RingButton x={-0.13} z={0.195} material={M.play} />

      {/* 8 performance pads (2 × 4) and the pad-mode buttons above them */}
      {PADS.map((row, r) =>
        row.map((mat, c) => <B key={`${r}${c}`} size={[0.033, 0.006, 0.033]} position={[-0.06 + c * 0.04, TOP + 0.003, 0.152 + r * 0.04]} material={mat} />),
      )}
      {[0, 1, 2, 3].map((c) => <B key={c} size={[0.03, 0.003, 0.008]} position={[-0.06 + c * 0.04, TOP + 0.0015, 0.118]} material={M.line} />)}

      {/* Tempo slider on the right of each deck */}
      <B size={[0.006, 0.001, 0.12]} position={[0.14, TOP + 0.0005, 0.1]} material={M.platter} />
      <B size={[0.022, 0.012, 0.012]} position={[0.14, TOP + 0.006, 0.1]} material={M.silver} />

      {/* Loop In / Out and transport buttons along the back */}
      <Cyl r={0.008} h={0.005} position={[-0.13, TOP + 0.0025, -0.2]} material={M.orange} segments={12} />
      <Cyl r={0.008} h={0.005} position={[-0.105, TOP + 0.0025, -0.2]} material={M.orange} segments={12} />
      {[-0.06, -0.035, -0.01, 0.015, 0.04].map((bx) => <B key={bx} size={[0.016, 0.004, 0.009]} position={[bx, TOP + 0.002, -0.2]} material={M.line} />)}
      {[-0.13, -0.1, -0.07].map((bz) => <B key={bz} size={[0.014, 0.004, 0.009]} position={[0.14, TOP + 0.002, bz]} material={M.line} />)}
    </group>
  )
}

// Main screen drawn on a canvas: FindYourTracks results in a rekordbox-like dark UI.
function useScreenTexture() {
  return useMemo(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 })
    const g = canvas.getContext('2d')!
    g.fillStyle = '#07090d'
    g.fillRect(0, 0, 1280, 800)
    g.font = 'bold 40px system-ui, sans-serif'
    g.fillStyle = '#ffffff'
    g.fillText('FindYourTracks', 40, 62)
    g.font = '28px system-ui, sans-serif'
    g.fillStyle = '#8a93a6'
    g.fillText('DJ set · 15 s chunks · 5 s overlap', 760, 60)

    // Two waveform lanes
    const wave = (y: number, color: string, seed: number) => {
      g.fillStyle = color
      for (let i = 0; i < 300; i++) {
        const h = 8 + Math.abs(Math.sin(i * 0.37 + seed) * Math.cos(i * 0.11 + seed * 2)) * 70
        g.fillRect(40 + i * 4, y - h / 2, 3, h)
      }
    }
    wave(160, '#4ea3ff', 1)
    wave(270, '#ff9a3c', 4)
    g.fillStyle = '#ffffff'
    g.fillRect(639, 110, 3, 210)

    const rows = [
      ['00:00', 'Opening track', 'shazam'],
      ['04:35', 'Second track', 'acrcloud'],
      ['09:10', 'Third track', 'shazam'],
      ['13:50', 'Unidentified', '—'],
      ['17:25', 'Fifth track', 'audd'],
    ]
    rows.forEach(([t, title, backend], i) => {
      const y = 380 + i * 80
      g.fillStyle = i === 1 ? '#16314f' : i % 2 ? '#0d1118' : '#0a0d13'
      g.fillRect(40, y, 1200, 70)
      g.font = '30px ui-monospace, monospace'
      g.fillStyle = '#8a93a6'
      g.fillText(t, 64, y + 46)
      g.font = '32px system-ui, sans-serif'
      g.fillStyle = backend === '—' ? '#5c6473' : '#e8ecf3'
      g.fillText(title, 220, y + 46)
      g.fillStyle = backend === '—' ? '#5c6473' : '#38e07b'
      g.fillText(backend, 1040, y + 46)
    })
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
}

function Mixer() {
  const screen = useScreenTexture()
  const channels = [-0.062, -0.022, 0.022, 0.062]
  return (
    <group>
      <B size={[0.235, 0.002, D - 0.03]} position={[0, TOP + 0.001, 0]} material={M.plate} />

      {/* Raised 10.1" touchscreen, tilted towards the DJ (back edge ≈ 133 mm high) */}
      <B size={[0.25, 0.06, 0.07]} position={[0, TOP + 0.03, -0.215]} material={M.body} />
      <group position={[0, TOP + 0.028, -0.165]} rotation={[0.4, 0, 0]}>
        <B size={[0.25, 0.02, 0.185]} position={[0, 0, 0]} material={M.body} />
        <mesh position={[-0.012, 0.0105, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.217, 0.136]} />
          <meshBasicMaterial map={screen} toneMapped={false} />
        </mesh>
        {[-0.09, -0.05, -0.01, 0.03, 0.07].map((bx) => <B key={bx} size={[0.03, 0.003, 0.008]} position={[bx, 0.011, -0.078]} material={M.line} />)}
        <Cyl r={0.011} h={0.016} position={[0.111, 0.018, -0.02]} material={M.silver} segments={16} />
      </group>

      {/* 4 channel strips: trim, EQ hi/mid/low, colour FX, level meter, cue, fader */}
      {channels.map((cx) => (
        <group key={cx}>
          {[-0.065, -0.04, -0.015, 0.01].map((kz) => <Knob key={kz} x={cx} z={kz} />)}
          <Knob x={cx} z={0.042} r={0.011} material={M.silver} />
          <B size={[0.003, 0.001, 0.075]} position={[cx + 0.015, TOP + 0.0005, -0.027]} material={M.meter} />
          <B size={[0.016, 0.004, 0.008]} position={[cx, TOP + 0.002, 0.075]} material={M.orange} />
          <B size={[0.004, 0.001, 0.07]} position={[cx, TOP + 0.0005, 0.13]} material={M.platter} />
          <B size={[0.018, 0.012, 0.01]} position={[cx, TOP + 0.006, 0.15]} material={M.silver} />
        </group>
      ))}

      {/* Crossfader */}
      <B size={[0.09, 0.001, 0.004]} position={[0, TOP + 0.0005, 0.215]} material={M.platter} />
      <B size={[0.01, 0.012, 0.018]} position={[0, TOP + 0.006, 0.215]} material={M.silver} />

      {/* Sound Color FX buttons (left) and Beat FX section (right) */}
      {[-0.05, -0.03, -0.01, 0.01].map((bz) => <B key={bz} size={[0.014, 0.004, 0.012]} position={[-0.097, TOP + 0.002, bz]} material={M.line} />)}
      <Knob x={-0.097} z={0.1} />
      <Knob x={-0.097} z={0.135} />
      <B size={[0.03, 0.002, 0.02]} position={[0.097, TOP + 0.001, -0.05]} material={M.fxScreen} />
      {[-0.015, 0.005, 0.025].map((bz) =>
        [0.088, 0.106].map((bx) => <B key={`${bx}${bz}`} size={[0.012, 0.004, 0.009]} position={[bx, TOP + 0.002, bz]} material={M.blue} />),
      )}
      <Knob x={0.097} z={0.075} r={0.01} />
      <RingButton x={0.097} z={0.17} material={M.play} />

      <Text position={[-0.07, TOP + 0.002, 0.235]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.011} color="#cfd2d8" anchorX="center">
        XDJ-AZ
      </Text>
    </group>
  )
}

export function Xdj({ spinning }: { spinning: boolean }) {
  return (
    <group>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.03} h={FOOT} position={[sx * (W / 2 - 0.07), FOOT / 2, sz * (D / 2 - 0.07)]} material={M.silver} segments={20} />))}
      <RoundedBox args={[W, BODY, D]} radius={0.01} smoothness={2} position={[0, FOOT + BODY / 2, 0]} material={M.body} castShadow receiveShadow />
      {[-0.1175, 0.1175].map((lx) => <B key={lx} size={[0.002, 0.0006, D - 0.03]} position={[lx, TOP + 0.0003, 0]} material={M.line} />)}
      {/* Headphone jacks on the front panel */}
      {[-0.015, 0.015].map((jx) => (
        <mesh key={jx} position={[jx, FOOT + BODY / 2, D / 2 + 0.001]} rotation={[Math.PI / 2, 0, 0]} material={M.silver}>
          <cylinderGeometry args={[0.005, 0.005, 0.003, 12]} />
        </mesh>
      ))}
      <Deck x={-DECK_X} spinning={spinning} />
      <Deck x={DECK_X} spinning={spinning} />
      <Mixer />
    </group>
  )
}
