"use client"

import { useEffect, useMemo, useState } from "react"

/**
 * CelebrationEffects
 * - Render lightweight confetti/balloon emoji animations without external deps
 * Props:
 *  - kind: 'congrats' | 'birthday' | 'anniversary'
 *  - triggerKey: any (change to re-trigger)
 *  - durationMs: number (default 2200)
 */
export default function CelebrationEffects({ kind = 'congrats', triggerKey, durationMs = 2200 }) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (triggerKey == null) return
    setActive(true)
    const t = setTimeout(() => setActive(false), durationMs)
    return () => clearTimeout(t)
  }, [triggerKey, durationMs])

  const [pieces, setPieces] = useState([])

  // Generate pieces only on client to prevent hydration mismatch
  useEffect(() => {
    if (active) {
      const count = kind === 'congrats' ? 80 : 45
      const arr = Array.from({ length: count }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 200,
        rotate: Math.floor(Math.random() * 360),
        emoji: selectEmoji(kind),
        scale: 0.8 + Math.random() * 0.8,
        duration: 1500 + Math.random() * 1200
      }))
      setPieces(arr)
    } else {
      setPieces([])
    }
  }, [active, kind, triggerKey])

  if (!active || pieces.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map(p => (
        <span
          key={`${kind}-${p.id}-${triggerKey}`}
          className={kind === 'congrats' ? "celebrate-fall" : "celebrate-rise"}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            top: kind === 'congrats' ? '-10%' : '100%',
            animationDelay: `${p.delay}ms`,
            animationDuration: `${p.duration}ms`,
            transform: `rotate(${p.rotate}deg) scale(${p.scale})`,
            fontSize: kind === 'congrats' ? '20px' : '26px',
            filter: 'drop-shadow(0 1px 0 rgba(0,0,0,0.1))'
          }}
        >{p.emoji}</span>
      ))}

      {/* styles */}
      <style jsx>{`
        @keyframes fallConfetti {
          0% { transform: translateY(-10vh) rotate(0deg) scale(1); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg) scale(1); opacity: 0.9; }
        }
        @keyframes riseBalloons {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(-115vh) translateX(-10px); opacity: 0; }
        }
        .celebrate-fall { animation-name: fallConfetti; animation-timing-function: ease-in; }
        .celebrate-rise { animation-name: riseBalloons; animation-timing-function: ease-out; }
      `}</style>
    </div>
  )
}

function selectEmoji(kind) {
  if (kind === 'birthday') {
    const options = ['🎉','🎂','🎈','🎁','🥳','🍰']
    return options[Math.floor(Math.random() * options.length)]
  }
  if (kind === 'anniversary') {
    const options = ['🎉','💐','💞','🎊','🥂','💖']
    return options[Math.floor(Math.random() * options.length)]
  }
  // congrats
  const options = ['🎉','🎊','✨','🥳','🏆','🌟']
  return options[Math.floor(Math.random() * options.length)]
}
