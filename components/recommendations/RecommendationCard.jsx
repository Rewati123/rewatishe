"use client"

import { useState } from 'react'
import { ChevronDown, ChevronRight, Lightbulb, TrendingUp, Target, Clock, Star } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

const RecommendationCard = ({ 
  recommendations = [], 
  title = "Recommendations", 
  className = "",
  onApply = null,
  variant = "default" // default, compact, inline
}) => {
  const [expandedItems, setExpandedItems] = useState(new Set())
  const [appliedItems, setAppliedItems] = useState(new Set())

  if (!recommendations || recommendations.length === 0) {
    return null
  }

  const toggleExpanded = (index) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedItems(newExpanded)
  }

  const handleApply = (recommendation, index) => {
    if (onApply) {
      onApply(recommendation)
    }
    setAppliedItems(prev => new Set([...prev, index]))
  }

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
      case 'critical':
        return <Star className="h-4 w-4 text-red-500" />
      case 'medium':
        return <TrendingUp className="h-4 w-4 text-yellow-500" />
      default:
        return <Lightbulb className="h-4 w-4 text-blue-500" />
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
      case 'critical':
        return 'destructive'
      case 'medium':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  if (variant === 'compact') {
    return (
      <div className={`space-y-2 ${className}`}>
        {recommendations.slice(0, 3).map((rec, index) => (
          <div key={index} className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
            {getPriorityIcon(rec.priority)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{rec.title}</p>
              <p className="text-xs text-gray-600 truncate">{rec.description}</p>
            </div>
            {rec.actionable && (
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => handleApply(rec, index)}
                disabled={appliedItems.has(index)}
              >
                {appliedItems.has(index) ? 'Applied' : 'Apply'}
              </Button>
            )}
          </div>
        ))}
      </div>
    )
  }

  if (variant === 'inline') {
    return (
      <div className={`bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200 ${className}`}>
        <div className="flex items-start gap-3">
          <Lightbulb className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">{title}</h4>
            <div className="space-y-2">
              {recommendations.slice(0, 2).map((rec, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-800">{rec.title}</p>
                    {rec.description && (
                      <p className="text-xs text-gray-600 mt-1">{rec.description}</p>
                    )}
                  </div>
                  {rec.actionable && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="ml-3"
                      onClick={() => handleApply(rec, index)}
                      disabled={appliedItems.has(index)}
                    >
                      {appliedItems.has(index) ? '✓' : 'Apply'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Lightbulb className="h-5 w-5 text-blue-600" />
          {title}
          {recommendations.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {recommendations.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {recommendations.map((recommendation, index) => (
          <div key={index} className="border rounded-lg p-3 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 flex-1">
                {getPriorityIcon(recommendation.priority)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-medium text-gray-900">
                      {recommendation.title}
                    </h4>
                    {recommendation.priority && (
                      <Badge variant={getPriorityColor(recommendation.priority)} className="text-xs">
                        {recommendation.priority}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">
                    {recommendation.description}
                  </p>
                  
                  {recommendation.engagement_boost && (
                    <div className="flex items-center gap-1 mt-1">
                      <TrendingUp className="h-3 w-3 text-green-600" />
                      <span className="text-xs text-green-600 font-medium">
                        {recommendation.engagement_boost} engagement boost
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {recommendation.actionable && (
                  <Button 
                    size="sm" 
                    variant={appliedItems.has(index) ? "secondary" : "outline"}
                    onClick={() => handleApply(recommendation, index)}
                    disabled={appliedItems.has(index)}
                  >
                    {appliedItems.has(index) ? 'Applied' : 'Apply'}
                  </Button>
                )}
                
                {(recommendation.example || recommendation.suggestions || recommendation.tactics) && (
                  <Collapsible>
                    <CollapsibleTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => toggleExpanded(index)}
                      >
                        {expandedItems.has(index) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <div className="bg-gray-50 rounded p-3 space-y-2">
                        {recommendation.example && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Example:</p>
                            <p className="text-xs text-gray-600 italic">"{recommendation.example}"</p>
                          </div>
                        )}
                        
                        {recommendation.suggestions && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Suggestions:</p>
                            <ul className="space-y-1">
                              {recommendation.suggestions.map((suggestion, i) => (
                                <li key={i} className="text-xs text-gray-600 flex items-start gap-1">
                                  <span className="text-blue-600">•</span>
                                  <span>{suggestion}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {recommendation.tactics && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Tactics:</p>
                            <ul className="space-y-1">
                              {recommendation.tactics.map((tactic, i) => (
                                <li key={i} className="text-xs text-gray-600 flex items-start gap-1">
                                  <span className="text-green-600">✓</span>
                                  <span>{tactic}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {(recommendation.expectedROI || recommendation.difficulty || recommendation.timeframe) && (
                          <div className="flex gap-4 pt-2 border-t border-gray-200">
                            {recommendation.expectedROI && (
                              <div className="text-center">
                                <p className="text-xs font-medium text-gray-700">ROI</p>
                                <p className="text-xs text-green-600 font-semibold">
                                  {recommendation.expectedROI}
                                </p>
                              </div>
                            )}
                            {recommendation.difficulty && (
                              <div className="text-center">
                                <p className="text-xs font-medium text-gray-700">Difficulty</p>
                                <p className="text-xs text-gray-600">
                                  {recommendation.difficulty}
                                </p>
                              </div>
                            )}
                            {recommendation.timeframe && (
                              <div className="text-center">
                                <p className="text-xs font-medium text-gray-700">Timeframe</p>
                                <p className="text-xs text-gray-600">
                                  {recommendation.timeframe}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default RecommendationCard
