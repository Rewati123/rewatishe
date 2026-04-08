"use client"

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useSettingsStore = create(
  persist(
    (set, get) => ({
      // Account settings
      account: {
        twoFactorEnabled: false,
        profileVisibility: 'public',
        showActivity: true,
        showConnections: true,
        searchEngineVisibility: true
      },

      // Communication settings
      communications: {
        email: {
          connections: true,
          messages: true,
          posts: false,
          jobs: true,
          marketing: false
        },
        push: {
          enabled: true,
          messages: true,
          connections: true,
          posts: false,
          jobs: true
        },
        sms: {
          enabled: false,
          security: true,
          marketing: false
        }
      },

      // Privacy settings
      privacy: {
        analytics: true,
        personalization: true,
        advertising: false,
        research: false
      },

      // Premium settings
      premium: {
        plan: 'free',
        billingCycle: 'monthly',
        autoRenew: true
      },

      // Actions
      updateAccountSettings: (updates) =>
        set((state) => ({
          account: { ...state.account, ...updates }
        })),

      updateCommunicationSettings: (category, updates) =>
        set((state) => ({
          communications: {
            ...state.communications,
            [category]: { ...state.communications[category], ...updates }
          }
        })),

      updatePrivacySettings: (updates) =>
        set((state) => ({
          privacy: { ...state.privacy, ...updates }
        })),

      updatePremiumSettings: (updates) =>
        set((state) => ({
          premium: { ...state.premium, ...updates }
        })),

      // Reset all settings
      resetSettings: () =>
        set({
          account: {
            twoFactorEnabled: false,
            profileVisibility: 'public',
            showActivity: true,
            showConnections: true,
            searchEngineVisibility: true
          },
          communications: {
            email: {
              connections: true,
              messages: true,
              posts: false,
              jobs: true,
              marketing: false
            },
            push: {
              enabled: true,
              messages: true,
              connections: true,
              posts: false,
              jobs: true
            },
            sms: {
              enabled: false,
              security: true,
              marketing: false
            }
          },
          privacy: {
            analytics: true,
            personalization: true,
            advertising: false,
            research: false
          },
          premium: {
            plan: 'free',
            billingCycle: 'monthly',
            autoRenew: true
          }
        })
    }),
    {
      name: 'settings-storage'
    }
  )
)

export default useSettingsStore