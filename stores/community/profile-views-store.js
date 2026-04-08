// /stores/community/profile-views-store.js
import { create } from "zustand"

export const useProfileViewsStore = create((set) => ({
  views: [],
  loading: false,
  error: null,

  setViews: (views) => set({ views }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}))
