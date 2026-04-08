import { useState, useEffect, useCallback } from 'react'
import { AIRankingService } from '@/lib/services/ai-ranking-service'
import { useAuth } from './useAuth'

export function useAIRanking(options = {}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isAIRanked, setIsAIRanked] = useState(false)
  const { user } = useAuth()

  const {
    category = null,
    searchQuery = null,
    limit = 20,
    autoLoad = true
  } = options

  const loadProducts = useCallback(async (customOptions = {}) => {
    setLoading(true)
    setError(null)

    try {
      const result = await AIRankingService.getRankedProducts({
        userId: user?.id,
        category: customOptions.category || category,
        searchQuery: customOptions.searchQuery || searchQuery,
        limit: customOptions.limit || limit,
        ...customOptions
      })

      if (result.success) {
        setProducts(result.data)
        setIsAIRanked(result.isAIRanked)
      } else {
        throw new Error(result.error)
      }
    } catch (err) {
      setError(err.message)
      console.error('AI Ranking Error:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, category, searchQuery, limit])

  const refreshProducts = useCallback(() => {
    loadProducts()
  }, [loadProducts])

  const searchProducts = useCallback((query) => {
    loadProducts({ searchQuery: query })
  }, [loadProducts])

  const filterByCategory = useCallback((cat) => {
    loadProducts({ category: cat })
  }, [loadProducts])

  useEffect(() => {
    if (autoLoad) {
      loadProducts()
    }
  }, [autoLoad, loadProducts])

  return {
    products,
    loading,
    error,
    isAIRanked,
    loadProducts,
    refreshProducts,
    searchProducts,
    filterByCategory
  }
}

export default useAIRanking