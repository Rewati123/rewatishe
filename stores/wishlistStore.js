import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import comprehensiveRealtimeService from '@/lib/services/comprehensive-realtime-service';

const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],
      realtimeSubscribed: false,
      
      addItem: (product) => {
        const items = get().items;
        const existingItem = items.find(item => item.id === product.id);
        
        if (!existingItem) {
          set({
            items: [...items, product]
          });
        }
      },
      
      removeItem: (productId) => {
        set({
          items: get().items.filter(item => item.id !== productId)
        });
      },
      
      isInWishlist: (productId) => {
        return get().items.some(item => item.id === productId);
      },
      
      getTotalItems: () => {
        return get().items.length;
      },
      
      clearWishlist: () => {
        set({ items: [] });
      },
      
      // Initialize realtime subscription
      initRealtime: () => {
        if (get().realtimeSubscribed) return
        
        const unsubscribe = comprehensiveRealtimeService.addEventListener('wishlist_items', (payload) => {
          const { eventType, new: newItem, old: oldItem } = payload
          const { items } = get()
          
          if (eventType === 'INSERT') {
            set({ items: [...items, newItem] })
          } else if (eventType === 'UPDATE') {
            set({ items: items.map(item => item.id === newItem.id ? { ...item, ...newItem } : item) })
          } else if (eventType === 'DELETE') {
            set({ items: items.filter(item => item.id !== oldItem.id) })
          }
        })
        
        set({ realtimeSubscribed: true, unsubscribe })
      }
    }),
    {
      name: 'wishlist-storage'
    }
  )
);

export default useWishlistStore;