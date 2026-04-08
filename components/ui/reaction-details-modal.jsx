"use client"

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { 
  ThumbsUp, 
  Heart, 
  Clap, 
  PartyPopper, 
  Trophy, 
  Lightbulb,
  X
} from 'lucide-react'

const reactionConfig = {
  celebrate: { icon: PartyPopper, label: 'Celebrate', color: 'text-yellow-600' },
  clap: { icon: Clap, label: 'Clap', color: 'text-green-600' },
  love: { icon: Heart, label: 'Love', color: 'text-red-600' },
  support: { icon: ThumbsUp, label: 'Support', color: 'text-blue-600' },
  insightful: { icon: Lightbulb, label: 'Insightful', color: 'text-orange-600' },
  achievement: { icon: Trophy, label: 'Achievement', color: 'text-purple-600' }
}

export default function ReactionDetailsModal({ 
  isOpen, 
  onClose, 
  reactions = [], 
  reactionCounts = {} 
}) {
  const [activeTab, setActiveTab] = useState('all')

  const filteredReactions = activeTab === 'all' 
    ? reactions 
    : reactions.filter(r => r.reaction_type === activeTab)

  const reactionTabs = [
    { id: 'all', label: 'All', count: reactions.length },
    ...Object.entries(reactionCounts)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => ({
        id: type,
        label: reactionConfig[type]?.label || type,
        icon: reactionConfig[type]?.icon,
        count
      }))
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[600px] p-0">
        <DialogHeader className="px-4 py-3 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold">
              Reactions
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Reaction Tabs */}
        <div className="flex border-b bg-gray-50 px-4">
          {reactionTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {Icon && <Icon className="w-4 h-4" />}
                <span>{tab.label}</span>
                <span className="text-xs text-gray-500">({tab.count})</span>
              </button>
            )
          })}
        </div>

        {/* Reactions List */}
        <div className="flex-1 overflow-y-auto">
          {filteredReactions.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-4xl mb-2">😊</div>
              <p>No reactions yet</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {filteredReactions.map((reaction, index) => {
                const config = reactionConfig[reaction.reaction_type]
                const Icon = config?.icon
                
                return (
                  <div key={index} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg">
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={reaction.user.avatar_url} />
                        <AvatarFallback>
                          {reaction.user.full_name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      {Icon && (
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full border flex items-center justify-center">
                          <Icon className={`w-3 h-3 ${config.color}`} />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="font-medium text-sm text-gray-900">
                        {reaction.user.full_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {reaction.user.headline || reaction.user.username}
                      </div>
                    </div>

                    <div className="text-xs text-gray-400">
                      {new Date(reaction.created_at).toLocaleDateString()}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}