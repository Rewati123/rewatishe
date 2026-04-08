import { create } from 'zustand';

const useSidebarStore = create((set) => ({
  isSidebarCollapsed: false,
  setIsSidebarCollapsed: (value) => set({ isSidebarCollapsed: value }),
  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
}));

export default useSidebarStore;