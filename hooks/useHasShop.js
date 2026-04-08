import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import useAuthStore from '@/stores/authStore'

export function useHasShop() {
  const [hasShop, setHasShop] = useState(false)
  const [loading, setLoading] = useState(true)
  const { user, isAuthenticated } = useAuthStore()

  useEffect(() => {
    async function checkShop() {
      if (!isAuthenticated || !user?.id) {
        setHasShop(false)
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('shops')
          .select('id')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .single()

        setHasShop(!!data && !error)
      } catch (error) {
        setHasShop(false)
      } finally {
        setLoading(false)
      }
    }

    checkShop()
  }, [isAuthenticated, user?.id])

  return { hasShop, loading }
}