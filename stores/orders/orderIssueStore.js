/**
 * Order Issues Store
 * Zustand store for order issues and dispute management
 */

import { create } from 'zustand'
import { orderIssueService } from '@/lib/services/shared/orders/order-issue-service.js'

const useOrderIssueStore = create((set, get) => ({
  // State
  isLoadingIssues: false,
  isCreatingIssue: false,
  isUpdatingIssue: false,
  isDeletingIssue: false,
  isAddingComment: false,
  error: null,

  // Issue data
  issues: [],
  currentIssue: null,
  issueComments: [],

  // Pagination
  issuesPagination: {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
  },

  // Filters
  issueFilters: {
    issue_type: null,
    priority: null,
    status: null,
    reported_by: null,
    order_id: null,
    date_range: null
  },

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  setIssueFilters: (filters) => {
    set({ 
      issueFilters: { 
        ...get().issueFilters, 
        ...filters 
      } 
    })
  },

  setCurrentIssue: (issue) => {
    set({ currentIssue: issue })
  },

  // Fetch issues
  fetchIssues: async (options = {}) => {
    const { issueFilters, issuesPagination } = get()
    const queryOptions = { 
      ...issueFilters, 
      ...issuesPagination,
      ...options 
    }

    set({ isLoadingIssues: true, error: null })

    try {
      const result = await orderIssueService.getIssues(queryOptions)

      if (result.success) {
        set({ 
          issues: result.data.issues,
          issuesPagination: result.data.pagination,
          isLoadingIssues: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingIssues: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.fetchIssues - Error:', error)
      set({ 
        error: 'Failed to fetch issues',
        isLoadingIssues: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch issue by ID
  fetchIssueById: async (issueId) => {
    set({ isLoadingIssues: true, error: null })

    try {
      const result = await orderIssueService.getIssueById(issueId)

      if (result.success) {
        set({ 
          currentIssue: result.data,
          isLoadingIssues: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingIssues: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.fetchIssueById - Error:', error)
      set({ 
        error: 'Failed to fetch issue',
        isLoadingIssues: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Create issue
  createIssue: async (issueData) => {
    set({ isCreatingIssue: true, error: null })

    try {
      const result = await orderIssueService.createIssue(issueData)

      if (result.success) {
        const { issues } = get()
        set({ 
          issues: [result.data, ...issues],
          isCreatingIssue: false 
        })
      } else {
        set({ 
          error: result.error,
          isCreatingIssue: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.createIssue - Error:', error)
      set({ 
        error: 'Failed to create issue',
        isCreatingIssue: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Update issue
  updateIssue: async (issueId, updateData) => {
    set({ isUpdatingIssue: true, error: null })

    try {
      const result = await orderIssueService.updateIssue(issueId, updateData)

      if (result.success) {
        const { issues, currentIssue } = get()
        
        // Update in list
        const updatedIssues = issues.map(issue =>
          issue.id === issueId 
            ? { ...issue, ...result.data }
            : issue
        )

        // Update current if viewing details
        const updatedCurrent = currentIssue?.id === issueId
          ? { ...currentIssue, ...result.data }
          : currentIssue

        set({ 
          issues: updatedIssues,
          currentIssue: updatedCurrent,
          isUpdatingIssue: false 
        })
      } else {
        set({ 
          error: result.error,
          isUpdatingIssue: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.updateIssue - Error:', error)
      set({ 
        error: 'Failed to update issue',
        isUpdatingIssue: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Update issue status
  updateIssueStatus: async (issueId, status, resolution = null) => {
    set({ isUpdatingIssue: true, error: null })

    try {
      const result = await orderIssueService.updateIssueStatus(issueId, status, resolution)

      if (result.success) {
        const { issues, currentIssue } = get()
        
        // Update in list
        const updatedIssues = issues.map(issue =>
          issue.id === issueId 
            ? { ...issue, issue_status: status, resolution: resolution, ...result.data }
            : issue
        )

        // Update current if viewing details
        const updatedCurrent = currentIssue?.id === issueId
          ? { ...currentIssue, issue_status: status, resolution: resolution, ...result.data }
          : currentIssue

        set({ 
          issues: updatedIssues,
          currentIssue: updatedCurrent,
          isUpdatingIssue: false 
        })
      } else {
        set({ 
          error: result.error,
          isUpdatingIssue: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.updateIssueStatus - Error:', error)
      set({ 
        error: 'Failed to update issue status',
        isUpdatingIssue: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Delete issue
  deleteIssue: async (issueId) => {
    set({ isDeletingIssue: true, error: null })

    try {
      const result = await orderIssueService.deleteIssue(issueId)

      if (result.success) {
        const { issues } = get()
        const updatedIssues = issues.filter(issue => issue.id !== issueId)
        
        set({ 
          issues: updatedIssues,
          currentIssue: null,
          isDeletingIssue: false 
        })
      } else {
        set({ 
          error: result.error,
          isDeletingIssue: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.deleteIssue - Error:', error)
      set({ 
        error: 'Failed to delete issue',
        isDeletingIssue: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Add comment to issue
  addIssueComment: async (issueId, commentData) => {
    set({ isAddingComment: true, error: null })

    try {
      const result = await orderIssueService.addIssueComment(issueId, commentData)

      if (result.success) {
        const { issueComments } = get()
        set({ 
          issueComments: [result.data, ...issueComments],
          isAddingComment: false 
        })
      } else {
        set({ 
          error: result.error,
          isAddingComment: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.addIssueComment - Error:', error)
      set({ 
        error: 'Failed to add comment',
        isAddingComment: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch issue comments
  fetchIssueComments: async (issueId) => {
    set({ error: null })

    try {
      const result = await orderIssueService.getIssueComments(issueId)

      if (result.success) {
        set({ issueComments: result.data })
      } else {
        set({ error: result.error })
      }

      return result

    } catch (error) {
      console.error('❌ OrderIssueStore.fetchIssueComments - Error:', error)
      set({ error: 'Failed to fetch comments' })
      return { success: false, error: error.message }
    }
  },

  // Reset issue data
  resetIssues: () => {
    set({
      issues: [],
      currentIssue: null,
      issueComments: [],
      error: null
    })
  },

  // Get computed values
  getIssuesByStatus: (status) => {
    const { issues } = get()
    return issues.filter(issue => issue.issue_status === status)
  },

  getIssuesByPriority: (priority) => {
    const { issues } = get()
    return issues.filter(issue => issue.priority === priority)
  },

  getIssuesByType: (type) => {
    const { issues } = get()
    return issues.filter(issue => issue.issue_type === type)
  },

  getOpenIssues: () => {
    const { issues } = get()
    return issues.filter(issue => 
      ['open', 'in_progress', 'escalated'].includes(issue.issue_status)
    )
  },

  getHighPriorityIssues: () => {
    const { issues } = get()
    return issues.filter(issue => 
      ['high', 'urgent'].includes(issue.priority)
    )
  },

  getOverdueIssues: () => {
    const { issues } = get()
    const now = new Date()
    return issues.filter(issue => 
      issue.expected_resolution_date && 
      new Date(issue.expected_resolution_date) < now &&
      !['resolved', 'closed'].includes(issue.issue_status)
    )
  },

  getIssuesForOrder: (orderId) => {
    const { issues } = get()
    return issues.filter(issue => issue.order_id === orderId)
  },

  getIssueStats: () => {
    const { issues } = get()
    const stats = {
      total: issues.length,
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
      high_priority: 0,
      overdue: 0
    }

    const now = new Date()

    issues.forEach(issue => {
      stats[issue.issue_status] = (stats[issue.issue_status] || 0) + 1
      
      if (['high', 'urgent'].includes(issue.priority)) {
        stats.high_priority++
      }
      
      if (issue.expected_resolution_date && 
          new Date(issue.expected_resolution_date) < now &&
          !['resolved', 'closed'].includes(issue.issue_status)) {
        stats.overdue++
      }
    })

    return stats
  }
}))

export default useOrderIssueStore
