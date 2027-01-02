'use client'

import { useCallback, useEffect, useRef } from 'react'

// Critically damped springs: quick to follow, no wobble. Leaving is softer than following.
const FOLLOW = { stiffness: 170, damping: 26 }
const SETTLE = { stiffness: 80, damping: 18 }
const REST = 0.5

/**
 * Drives the .holo foil effect. Sets --px/--py (pointer position, 0–100)
 * and --rx/--ry (tilt in degrees) on the element while the pointer is over it.
 * One spring moves all of them, so the card keeps its momentum when the pointer
 * enters, changes direction, or leaves.
 * Put `ref` on the .holo element, and the handlers on a wrapper that does not tilt
 * where possible, so the tilt does not change the measured pointer position.
 * Does nothing for people who ask for reduced motion.
 */
export function useHolo<T extends HTMLElement>(maxTilt = 10) {
  const ref = useRef<T>(null)
  const frame = useRef<number | null>(null)
  const spring = useRef({ x: REST, y: REST, vx: 0, vy: 0, targetX: REST, targetY: REST, config: SETTLE })

  const animate = useCallback(() => {
    if (frame.current !== null) return
    let last: number | null = null

    const step = (now: number) => {
      const el = ref.current
      if (!el) {
        frame.current = null
        return
      }
      const s = spring.current
      const { stiffness, damping } = s.config
      // Cap the step, so a dropped frame does not make the card jump
      const dt = last === null ? 1 / 60 : Math.min((now - last) / 1000, 1 / 30)
      last = now
      s.vx += ((s.targetX - s.x) * stiffness - s.vx * damping) * dt
      s.vy += ((s.targetY - s.y) * stiffness - s.vy * damping) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt

      const settled =
        Math.abs(s.targetX - s.x) < 0.001 &&
        Math.abs(s.targetY - s.y) < 0.001 &&
        Math.abs(s.vx) < 0.01 &&
        Math.abs(s.vy) < 0.01
      if (settled) {
        s.x = s.targetX
        s.y = s.targetY
        s.vx = 0
        s.vy = 0
      }

      el.style.setProperty('--px', (s.x * 100).toFixed(2))
      el.style.setProperty('--py', (s.y * 100).toFixed(2))
      el.style.setProperty('--rx', `${((REST - s.y) * maxTilt).toFixed(3)}deg`)
      el.style.setProperty('--ry', `${((s.x - REST) * maxTilt).toFixed(3)}deg`)
      frame.current = settled ? null : requestAnimationFrame(step)
    }

    frame.current = requestAnimationFrame(step)
  }, [maxTilt])

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    },
    []
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const el = ref.current
      if (!el || e.pointerType === 'touch') return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const rect = e.currentTarget.getBoundingClientRect()
      const s = spring.current
      s.targetX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
      s.targetY = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
      s.config = FOLLOW
      el.classList.add('is-active')
      animate()
    },
    [animate]
  )

  const onPointerLeave = useCallback(() => {
    const el = ref.current
    if (!el) return
    const s = spring.current
    s.targetX = REST
    s.targetY = REST
    s.config = SETTLE
    el.classList.remove('is-active')
    animate()
  }, [animate])

  return { ref, onPointerMove, onPointerLeave }
}
