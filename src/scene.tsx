import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, Text, useCursor, useTexture } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { Xdj } from './xdj'

// All dimensions in metres. Hallway is z > 0, the room is z < 0, door wall at z = 0.
export type View = 'door' | 'overview' | 'dj' | 'computer' | 'cv' | 'card'
export type Item = Exclude<View, 'door' | 'overview'>

// Files in public/, resolved against the GitHub Pages sub-path.
const asset = (file: string) => import.meta.env.BASE_URL + file

const EMAIL = 'zakary.azmani@icloud.com'
const LINKEDIN = 'https://www.linkedin.com/in/zakary-azmani-a5222a265/'

type Link = { href: string; label: string }
export const ITEMS: Record<Item, { label: string; text: string; links?: Link[] }> = {
  dj: {
    label: 'FindYourTracks',
    text: 'Identifies every track of a DJ set from a YouTube or SoundCloud link.',
    links: [{ href: 'https://github.com/ZakITx/FindYourTracks', label: 'View the code on GitHub' }],
  },
  computer: {
    label: 'PasteurAIze',
    text: 'Since February 2026 I have been building PasteurAIze at Institut Pasteur: an agentic platform that helps research teams analyse biomedical data. Multi-agent orchestration with PydanticAI, RAG and text-to-SQL pipelines, sandboxed code execution.',
  },
  cv: {
    label: 'Résumé',
    text: 'AI Engineer: generative AI, agentic systems and data platforms.',
    links: [{ href: asset('Zakary_Azmani_CV.pdf'), label: 'Open the résumé (PDF)' }],
  },
  card: {
    label: 'Contact',
    text: 'Happy to talk about AI engineering, agents and data platforms.',
    links: [
      { href: `mailto:${EMAIL}`, label: EMAIL },
      { href: LINKEDIN, label: 'LinkedIn' },
    ],
  },
}

const DESK_Z = -4.3
const DESK_TOP = 0.75

const CAMERA: Record<View, { pos: [number, number, number]; target: [number, number, number] }> = {
  door: { pos: [0, 1.6, 3.2], target: [0, 1.3, 0] },
  overview: { pos: [0, 1.7, -1.5], target: [0, 0.9, DESK_Z] },
  dj: { pos: [-0.55, 1.32, -3.72], target: [-0.55, DESK_TOP + 0.05, DESK_Z - 0.12] },
  computer: { pos: [0.6, 1.08, -3.96], target: [0.6, 1.08, DESK_Z - 0.18] },
  cv: { pos: [0.97, 1.28, -3.86], target: [0.97, DESK_TOP, -4.06] },
  card: { pos: [0.05, 0.93, -3.94], target: [0.05, DESK_TOP, -4.05] },
}

const srgb = (t: THREE.Texture | THREE.Texture[]) => [t].flat().forEach((x) => (x.colorSpace = THREE.SRGBColorSpace))

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const mat = (color: string) => <meshStandardMaterial color={color} flatShading roughness={0.85} />

function Box({ size, position, color, ...rest }: { size: [number, number, number]; position: [number, number, number]; color: string; rotation?: [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow {...rest}>
      <boxGeometry args={size} />
      {mat(color)}
    </mesh>
  )
}

function CameraRig({ view }: { view: View }) {
  const camera = useThree((s) => s.camera)
  const target = useRef(new THREE.Vector3(...CAMERA.door.target))
  const prev = useRef<View>('door')

  useEffect(() => {
    const from = prev.current
    prev.current = view
    if (from === view) return
    const k = reducedMotion() ? 0 : 1
    const { pos, target: t } = CAMERA[view]
    const look = target.current
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    // Pass through the doorway when entering or leaving, so the camera never clips the wall.
    if (from === 'door' || view === 'door') {
      tl.to(camera.position, { x: 0, y: 1.6, z: from === 'door' ? -0.6 : 0.6, duration: 1.4 * k, delay: from === 'door' ? 0.5 * k : 0 })
    }
    tl.to(camera.position, { x: pos[0], y: pos[1], z: pos[2], duration: 1.2 * k })
    gsap.to(look, { x: t[0], y: t[1], z: t[2], duration: tl.duration() || 0, ease: 'power2.inOut' })
    return () => {
      tl.kill()
      gsap.killTweensOf(look)
    }
  }, [view, camera])

  useFrame(() => camera.lookAt(target.current))
  return null
}

function Door({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const hinge = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)
  useCursor(hover && !open)

  useEffect(() => {
    if (!hinge.current) return
    const tween = gsap.to(hinge.current.rotation, { y: open ? 1.75 : 0, duration: reducedMotion() ? 0 : 1.2, ease: 'power2.inOut', delay: open ? 0 : 1.2 })
    return () => { tween.kill() }
  }, [open])

  return (
    <group ref={hinge} position={[-0.45, 0, 0]}>
      <group
        position={[0.45, 1.05, 0]}
        onClick={(e) => { e.stopPropagation(); if (!open) onOpen() }}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <Box size={[0.9, 2.1, 0.05]} position={[0, 0, 0]} color={hover && !open ? '#8fb8b2' : '#7fa6a1'} />
        <Box size={[0.38, 0.1, 0.01]} position={[0, 0.35, 0.03]} color="#e9d8b4" />
        <Text position={[0, 0.35, 0.04]} fontSize={0.045} color="#4a3b2f" anchorX="center" anchorY="middle">
          Zakary Azmani
        </Text>
        <mesh position={[0.36, -0.05, 0.05]} castShadow>
          <sphereGeometry args={[0.035, 8, 6]} />
          {mat('#d4a64a')}
        </mesh>
      </group>
    </group>
  )
}

function Hallway() {
  return (
    <group>
      <Box size={[3, 0.02, 4]} position={[0, -0.01, 2]} color="#b9a99a" />
      <Box size={[0.7, 0.01, 0.45]} position={[0, 0.005, 0.4]} color="#c46a4f" />
      {/* Door wall: left, right and lintel around a 0.9 m × 2.1 m opening */}
      <Box size={[2.55, 2.8, 0.15]} position={[-1.725, 1.4, 0]} color="#efe2d2" />
      <Box size={[2.55, 2.8, 0.15]} position={[1.725, 1.4, 0]} color="#efe2d2" />
      <Box size={[0.9, 0.7, 0.15]} position={[0, 2.45, 0]} color="#efe2d2" />
      <Box size={[0.15, 2.8, 4]} position={[-1.5, 1.4, 2]} color="#e6d3c0" />
      <Box size={[0.15, 2.8, 4]} position={[1.5, 1.4, 2]} color="#e6d3c0" />
      <pointLight position={[0, 2.5, 1.8]} intensity={4} distance={6} color="#ffd8a8" />
    </group>
  )
}

function Room() {
  return (
    <group>
      <Box size={[6, 0.02, 5]} position={[0, -0.01, -2.5]} color="#c89b7b" />
      <Box size={[6, 0.02, 5]} position={[0, 2.81, -2.5]} color="#f6ede3" />
      <Box size={[6, 2.8, 0.15]} position={[0, 1.4, -5]} color="#f2dccb" />
      <Box size={[0.15, 2.8, 5]} position={[-3, 1.4, -2.5]} color="#ead2bf" />
      <Box size={[0.15, 2.8, 5]} position={[3, 1.4, -2.5]} color="#ead2bf" />
      <Box size={[2.6, 0.01, 1.8]} position={[0, 0.005, -3.6]} color="#9fb4a3" />
    </group>
  )
}

function Desk() {
  const legs: [number, number][] = [[-1.05, -0.35], [1.05, -0.35], [-1.05, 0.35], [1.05, 0.35]]
  return (
    <group position={[0, 0, DESK_Z]}>
      <Box size={[2.2, 0.05, 0.8]} position={[0, DESK_TOP - 0.025, 0]} color="#8d6e63" />
      {legs.map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.05, DESK_TOP - 0.05, 0.05]} position={[x, (DESK_TOP - 0.05) / 2, z]} color="#5d4037" />
      ))}
    </group>
  )
}

// Clickable desk object: hover highlight + label, click focuses the camera on it.
function Clickable({ item, position, view, setView, children }: { item: Item; position: [number, number, number]; view: View; setView: (v: View) => void; children: ReactNode }) {
  const [hover, setHover] = useState(false)
  const active = view !== 'door' && view !== item
  useCursor(hover && active)
  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); if (active) setView(item) }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true) }}
      onPointerOut={() => setHover(false)}
      scale={hover && active ? 1.03 : 1}
    >
      {children}
      {hover && active && (
        <Html center position={[0, 0.35, 0]} className="tag">{ITEMS[item].label}</Html>
      )}
    </group>
  )
}

// The screen shows a still of PasteurAIze; the screen recording plays (from the start, looped) while the computer is focused.
function Computer({ playing }: { playing: boolean }) {
  const poster = useTexture(asset('pasteuraize-poster.jpg'), srgb)
  const video = useMemo(
    () => Object.assign(document.createElement('video'), { src: asset('pasteuraize.mp4'), muted: true, defaultMuted: true, loop: true, playsInline: true, preload: 'none' }),
    [],
  )
  const videoTexture = useMemo(() => Object.assign(new THREE.VideoTexture(video), { colorSpace: THREE.SRGBColorSpace }), [video])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!playing) return
    const onPlaying = () => setReady(true)
    video.addEventListener('playing', onPlaying)
    video.currentTime = 0
    video.play().catch(() => {})
    return () => {
      video.removeEventListener('playing', onPlaying)
      video.pause()
      setReady(false)
    }
  }, [playing, video])

  return (
    <group>
      <Box size={[0.2, 0.01, 0.15]} position={[0, 0.005, 0]} color="#3a3a3a" />
      <Box size={[0.04, 0.2, 0.04]} position={[0, 0.1, -0.02]} color="#3a3a3a" />
      <Box size={[0.64, 0.357, 0.03]} position={[0, 0.33, 0]} color="#2b2b2b" />
      {/* 0.6 × 0.317 m matches the recording's 1600 × 846 aspect ratio */}
      <mesh position={[0, 0.33, 0.016]}>
        <planeGeometry args={[0.6, 0.317]} />
        <meshBasicMaterial map={ready ? videoTexture : poster} toneMapped={false} />
      </mesh>
      <Box size={[0.42, 0.015, 0.13]} position={[0, 0.008, 0.3]} color="#e8e2d8" />
    </group>
  )
}

function Resume() {
  const page = useTexture(asset('cv-page.jpg'), srgb)
  return (
    <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, -0.15]} receiveShadow>
      <planeGeometry args={[0.21, 0.297]} />
      <meshStandardMaterial map={page} roughness={0.9} />
    </mesh>
  )
}

// 85 × 55 mm card; the printed face is a canvas texture (10 px per mm), no font download needed.
function useCardTexture() {
  return useMemo(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 850, height: 550 })
    const g = canvas.getContext('2d')!
    g.fillStyle = '#f3e6c9'
    g.fillRect(0, 0, 850, 550)
    g.fillStyle = '#c46a4f'
    g.fillRect(60, 200, 90, 6)
    g.fillStyle = '#3b2f26'
    g.font = '600 64px system-ui, sans-serif'
    g.fillText('Zakary Azmani', 60, 160)
    g.font = '36px system-ui, sans-serif'
    g.fillStyle = '#6b5646'
    g.fillText('AI Engineer', 60, 260)
    g.font = '34px system-ui, sans-serif'
    g.fillStyle = '#3b2f26'
    g.fillText(EMAIL, 60, 410)
    g.fillText('linkedin.com/in/zakary-azmani', 60, 470)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }, [])
}

function BusinessCard() {
  const face = useCardTexture()
  return (
    <group rotation={[0, 0.2, 0]}>
      <Box size={[0.085, 0.003, 0.055]} position={[0, 0.0015, 0]} color="#e9d8b4" />
      <mesh position={[0, 0.0031, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.085, 0.055]} />
        <meshStandardMaterial map={face} roughness={0.9} />
      </mesh>
    </group>
  )
}

export function Scene({ view, setView }: { view: View; setView: (v: View) => void }) {
  return (
    <>
      <color attach="background" args={['#2b2420']} />
      <hemisphereLight args={['#fff1e0', '#8a6f5a', 1.2]} />
      <pointLight position={[0, 2.4, -3.6]} intensity={8} distance={8} color="#ffcf9a" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.001} />
      <CameraRig view={view} />
      <Hallway />
      <Door open={view !== 'door'} onOpen={() => setView('overview')} />
      <Room />
      <Desk />
      <Clickable item="dj" position={[-0.55, DESK_TOP, DESK_Z - 0.1]} view={view} setView={setView}><Xdj spinning={view === 'dj'} /></Clickable>
      <Clickable item="computer" position={[0.6, DESK_TOP, DESK_Z - 0.2]} view={view} setView={setView}><Suspense fallback={null}><Computer playing={view === 'computer'} /></Suspense></Clickable>
      <Clickable item="cv" position={[0.97, DESK_TOP, -4.06]} view={view} setView={setView}><Suspense fallback={null}><Resume /></Suspense></Clickable>
      <Clickable item="card" position={[0.05, DESK_TOP, -4.05]} view={view} setView={setView}><BusinessCard /></Clickable>
    </>
  )
}
