'use client'

import { useEffect, useRef, useState } from 'react'

const ASPECT = 1402 / 1122

/**
 * Shows the illustrated portrait. Moving the cursor (or a finger) over it paints a soft brush that reveals the
 * original photo underneath; the brush fades away again after a moment. With reduced motion it is a plain crossfade.
 */
export function BrushReveal({ base, reveal, alt, className = '' }: { base: string; reveal: string; alt: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [calm, setCalm] = useState(false)

  useEffect(() => {
    setCalm(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  useEffect(() => {
    const el = canvas.current
    const box = wrap.current
    if (!el || !box || calm) return
    const out = el.getContext('2d')!
    const mask = document.createElement('canvas')
    const tmp = document.createElement('canvas')
    const m = mask.getContext('2d')!
    const t = tmp.getContext('2d')!
    const anime = new Image()
    const photo = new Image()
    let loaded = 0
    let raf = 0
    let activeUntil = 0
    let last: { x: number; y: number } | null = null
    let dead = false

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(box.clientWidth * dpr)
      const h = Math.round(w / ASPECT)
      for (const c of [el, mask, tmp]) { c.width = w; c.height = h }
    }
    const draw = () => {
      const { width: w, height: h } = el
      out.clearRect(0, 0, w, h)
      out.globalCompositeOperation = 'source-over'
      out.drawImage(anime, 0, 0, w, h)
      t.globalCompositeOperation = 'source-over'
      t.clearRect(0, 0, w, h)
      t.drawImage(mask, 0, 0)
      t.globalCompositeOperation = 'source-in'
      t.drawImage(photo, 0, 0, w, h)
      out.globalCompositeOperation = 'destination-out'
      out.drawImage(mask, 0, 0)
      out.globalCompositeOperation = 'source-over'
      out.drawImage(tmp, 0, 0)
    }
    const frame = () => {
      raf = 0
      m.globalCompositeOperation = 'destination-out'
      m.fillStyle = 'rgba(0,0,0,0.045)'
      m.fillRect(0, 0, mask.width, mask.height)
      m.globalCompositeOperation = 'source-over'
      draw()
      if (performance.now() < activeUntil) raf = requestAnimationFrame(frame)
    }
    const wake = (ms: number) => {
      activeUntil = performance.now() + ms
      if (!raf && !dead) raf = requestAnimationFrame(frame)
    }
    const stamp = (x: number, y: number) => {
      const r = mask.width * 0.13
      const g = m.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(0.55, 'rgba(0,0,0,0.9)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.fillStyle = g
      m.beginPath()
      m.arc(x, y, r, 0, Math.PI * 2)
      m.fill()
    }
    const point = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      return { x: ((e.clientX - rect.left) / rect.width) * el.width, y: ((e.clientY - rect.top) / rect.height) * el.height }
    }
    const move = (e: PointerEvent) => {
      const p = point(e)
      const from = last ?? p
      const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (mask.width * 0.03)))
      for (let i = 1; i <= steps; i++) stamp(from.x + ((p.x - from.x) * i) / steps, from.y + ((p.y - from.y) * i) / steps)
      last = p
      wake(2200)
    }
    const leave = () => { last = null; wake(1800) }
    const start = () => {
      if (++loaded < 2 || dead) return
      size()
      draw()
      setReady(true)
    }
    anime.onload = photo.onload = start
    anime.src = base
    photo.src = reveal
    const resize = () => { if (loaded >= 2) { size(); draw() } }
    window.addEventListener('resize', resize)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointercancel', leave)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointercancel', leave)
    }
  }, [base, reveal, calm])

  return (
    <div ref={wrap} role="img" aria-label={alt} className={`group relative w-full select-none ${className}`} style={{ aspectRatio: ASPECT }}>
      {/* Plain images: the no-JS and reduced-motion version, and what shows until the canvas is ready. */}
      <img src={base} alt="" draggable={false} className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${calm ? 'group-hover:opacity-0' : ready ? 'opacity-0' : ''}`} />
      {calm ? <img src={reveal} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100" /> : null}
      {calm ? null : <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-pan-y" />}
    </div>
  )
}
