"use client"

import { useEffect, useState } from 'react'
import { 
  Heart, 
  HandMetal as Clap, 
  Lightbulb, 
  PartyPopper, 
  ThumbsUp, 
  Trophy 
} from 'lucide-react'

const reactionAnimations = {
  celebrate: { icon: PartyPopper, color: 'text-yellow-500', particles: '🎉' },
  clap: { icon: Clap, color: 'text-green-500', particles: '👏' },
  love: { icon: Heart, color: 'text-red-500', particles: '❤️' },
  support: { icon: ThumbsUp, color: 'text-blue-500', particles: '👍' },
  insightful: { icon: Lightbulb, color: 'text-orange-500', particles: '💡' },
  achievement: { icon: Trophy, color: 'text-purple-500', particles: '🏆' }
}

export default function CelebrationAnimation({ 
  reaction, 
  triggerKey, 
  onComplete 
}) {
  const [particles, setParticles] = useState([])
  const [showPulse, setShowPulse] = useState(false)

  useEffect(() => {
    if (!reaction || !triggerKey) return

    setShowPulse(true)
    
    // Create floating particles
    const newParticles = Array.from({ length: 8 }, (_, i) => ({
      id: `${triggerKey}-${i}`,
      x: Math.random() * 300 - 150,
      y: Math.random() * 200 - 100,
      rotation: Math.random() * 360,
      delay: i * 100
    }))
    
    setParticles(newParticles)

    // Clean up animation
    const timeout = setTimeout(() => {
      setShowPulse(false)
      setParticles([])
      if (onComplete) onComplete()
    }, 2000)

    return () => clearTimeout(timeout)
  }, [reaction, triggerKey, onComplete])

  if (!reaction || !showPulse) return null

  const config = reactionAnimations[reaction.id] || reactionAnimations.celebrate

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {/* Central pulse animation */}
      <div className="relative">
        <div className={`w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center animate-bounce ${showPulse ? 'animate-pulse' : ''}`}>
          <config.icon className={`w-8 h-8 ${config.color}`} />
        </div>
        
        {/* Ripple effect */}
        <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-yellow-400 animate-ping opacity-75"></div>
        <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-yellow-300 animate-ping opacity-50" style={{ animationDelay: '0.2s' }}></div>
      </div>

      {/* Floating particles */}
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute text-2xl animate-bounce"
          style={{
            left: `calc(50% + ${particle.x}px)`,
            top: `calc(50% + ${particle.y}px)`,
            transform: `rotate(${particle.rotation}deg)`,
            animationDelay: `${particle.delay}ms`,
            animationDuration: '1.5s'
          }}
        >
          {config.particles}
        </div>
      ))}

      {/* Celebration text */}
      <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg animate-fade-in">
          <p className="text-sm font-medium text-gray-900 capitalize">
            {reaction.label}! 🎉
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </div>
  )
}