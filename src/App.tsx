import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ITEMS, Scene } from './scene'
import type { Item, View } from './scene'

export default function App() {
  const [view, setView] = useState<View>('door')
  const back = () => setView((v) => (v === 'door' ? v : v === 'overview' ? 'door' : 'overview'))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && back()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const item = view in ITEMS ? ITEMS[view as Item] : null

  return (
    <>
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 50, position: [0, 1.6, 3.2], near: 0.05, far: 50 }}>
        <Suspense fallback={null}>
          <Scene view={view} setView={setView} />
        </Suspense>
      </Canvas>

      <header className="title">
        <h1>Zakary Azmani</h1>
        <p>AI Engineer</p>
      </header>

      {view === 'door' && (
        <button className="hint" onClick={() => setView('overview')}>Click the door to come in</button>
      )}

      {view !== 'door' && (
        <button className="back" onClick={back}>← {view === 'overview' ? 'Leave' : 'Back'}</button>
      )}

      {item && (
        <aside className="panel">
          <h2>{item.label}</h2>
          <p>{item.text}</p>
          {item.links?.map((l) => (
            <a key={l.href} className="panel-link" href={l.href} {...(l.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}>
              {l.label}{l.href.startsWith('mailto:') ? '' : ' ↗'}
            </a>
          ))}
        </aside>
      )}
    </>
  )
}
