/**
 * Order Issue Service
 * Customer issue and dispute management operations
 */

import { supabase } from '@/lib/supabase.js'
import { validateOrderIssueData } from '@/lib/utils/orders/validators.js'
import { ISSUE_STATUS, ISSUE_TYPE, MESSAGES } from '@/lib/utils/orders/constants.js'
import { ERROR_CODES } from '@/lib/utils/orders/error-codes.js'

export const orderIssueService = {
  /**
   * Create order issue
   * @param {Object} issueData - Issue creation data
   * @returns {Object} Result with success/error status
   */
  async createOrderIssue(issueData) {
    console.log('🚨 OrderIssueService.createOrderIssue - Creating issue:', issueData)

    try {
      // Validate issue data
      const validation = validateOrderIssueData(issueData)
      if (!validation.isValid) {
        return {
          success: false,
          code:ERROR_CODES.VALIDATION_ERROR,
          MESSAGES:MESSAGES.SYSTEM_ERROR,
          data: null,
          error: validation.errors.join(', ')
        }
      }

      const { data, error } = await supabase
        .from('order_issues')
        .insert({
          order_id: issueData.order_id,
          order_item_id: issueData.order_item_id,
          issue_type: issueData.issue_type,
          subject: issueData.subject?.trim(),
          description: issueData.description.trim(),
          reported_by: issueData.reported_by,
          priority: issueData.priority || 'normal',
          status: ISSUE_STATUS.OPEN,
          attachments: issueData.attachments || [],
          contact_information: issueData.contact_information || {}
        })
        .select()

      if (error) {
        console.error('❌ OrderIssueService.createOrderIssue - Database error:', error)
        return {
          success: false,
          code:ERROR_CODES.ISSUE_CREATION_FAILED,
          data: null,
          error: error.message || 'Failed to create order issue'
        }
      }

      console.log('✅ OrderIssueService.createOrderIssue - Issue created successfully')
      return {
        success: true,
        message:MESSAGES.ISSUE_CREATED,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.createOrderIssue - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_CREATION_FAILED,
        data: null,
        error: 'An unexpected error occurred while creating order issue'
      }
    }
  },

  /**
   * Update issue status
   * @param {string} issueId - Issue ID
   * @param {string} status - New issue status
   * @param {Object} metadata - Additional metadata
   * @returns {Object} Result with success/error status
   */
  async updateIssueStatus(issueId, status, metadata = {}) {
    console.log('🔄 OrderIssueService.updateIssueStatus - Updating status:', { issueId, status })

    try {
      if (!issueId || !status) {
        return {
          success: false,
          code: ERROR_CODES.INVALID_REQUEST,
          data: null,
          error: 'Issue ID and status are required'
        }
      }

      if (!Object.values(ISSUE_STATUS).includes(status)) {
        return {
          success: false,
            code: ERROR_CODES.INVALID_FIELD_VALUE,
          data: null,
          error: 'Invalid issue status'
        }
      }

      const updateData = {
        status: status,
        updated_at: new Date().toISOString()
      }

      // Add status-specific fields
      switch (status) {
        case ISSUE_STATUS.IN_PROGRESS:
          updateData.assigned_to = metadata.assigned_to
          updateData.assigned_at = new Date().toISOString()
          break
        case ISSUE_STATUS.RESOLVED:
          updateData.resolved_at = new Date().toISOString()
          updateData.resolved_by = metadata.resolved_by
          updateData.resolution_notes = metadata.resolution_notes
          break
        case ISSUE_STATUS.CLOSED:
          updateData.closed_at = new Date().toISOString()
          updateData.closed_by = metadata.closed_by
          updateData.closure_reason = metadata.closure_reason
          break
        case ISSUE_STATUS.ESCALATED:
          updateData.escalated_at = new Date().toISOString()
          updateData.escalated_to = metadata.escalated_to
          updateData.escalation_reason = metadata.escalation_reason
          break
      }

      if (metadata.admin_notes) {
        updateData.admin_notes = metadata.admin_notes
      }

      const { data, error } = await supabase
        .from('order_issues')
        .update(updateData)
        .eq('id', issueId)
        .select()

      if (error) {
        console.error('❌ OrderIssueService.updateIssueStatus - Database error:', error)
        return {
          success: false,
            code: ERROR_CODES.ISSUE_UPDATE_FAILED,
          data: null,
          error: error.message || 'Failed to update issue status'
        }
      }

      console.log('✅ OrderIssueService.updateIssueStatus - Status updated successfully')
      return {
        success: true,
        message: MESSAGES.ISSUE_UPDATED,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.updateIssueStatus - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_UPDATE_FAILED,
        data: null,
        error: 'An unexpected error occurred while updating issue status'
      }
    }
  },

  /**
   * Get user issues
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Object} Result with issues data
   */
  async getUserIssues(userId, options = {}) {
    console.log('📋 OrderIssueService.getUserIssues - Fetching user issues:', userId)

    try {
      if (!userId) {
        return {
          success: false,
            code: ERROR_CODES.MISSING_REQUIRED_FIELDS,
          data: null,
          error: 'User ID is required'
        }
      }

      const {
        page = 1,
        limit = 20,
        status = null,
        issue_type = null,
        sort_by = 'created_at',
        sort_order = 'desc'
      } = options

      const offset = (page - 1) * limit

      let query = supabase
        .from('order_issues')
        .select(`
          *,
          orders (
            order_number,
            total_amount
          ),
          order_items (
            id,
            product_title,
            total_price
          ),
          assigned_to_profile:profiles!assigned_to (
            id,
            full_name,
            email
          )
        `)
        .eq('reported_by', userId)
        .order(sort_by, { ascending: sort_order === 'asc' })
        .range(offset, offset + limit - 1)

      // Apply filters
      if (status) {
        query = query.eq('status', status)
      }
      if (issue_type) {
        query = query.eq('issue_type', issue_type)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('❌ OrderIssueService.getUserIssues - Database error:', error)
        return {
          success: false,
        code: ERROR_CODES.ISSUE_FETCH_FAILED,
          data: null,
          error: error.message || 'Failed to fetch user issues'
        }
      }

      console.log('✅ OrderIssueService.getUserIssues - Issues fetched successfully')
      return {
        success: true,
        message: data.length === 0 ? MESSAGES.NO_ISSUES_FOUND : MESSAGES.ISSUES_RETRIEVED,
        data: {
          issues: data || [],
          pagination: {
            page: page,
            limit: limit,
            total: count,
            total_pages: count ? Math.ceil(count / limit) : 0
          }
        },
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.getUserIssues - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_FETCH_FAILED,
        data: null,
        error: 'An unexpected error occurred while fetching user issues'
      }
    }
  },

  /**
   * Get vendor issues
   * @param {string} vendorId - Vendor shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with issues data
   */
  async getVendorIssues(vendorId, options = {}) {
    console.log('🏪 OrderIssueService.getVendorIssues - Fetching vendor issues:', vendorId)

    try {
      if (!vendorId) {
        return {
          success: false,
          code: ERROR_CODES.MISSING_REQUIRED_FIELDS,
          data: null,
          error: 'Vendor ID is required'
        }
      }

      const {
        page = 1,
        limit = 20,
        status = null,
        issue_type = null,
        sort_by = 'created_at',
        sort_order = 'desc'
      } = options

      const offset = (page - 1) * limit

      let query = supabase
        .from('order_issues')
        .select(`
          *,
          orders (
            order_number,
            total_amount,
            profiles (
              full_name,
              email
            )
          ),
          order_items!inner (
            id,
            product_title,
            vendor_id,
            total_price
          ),
          reported_by_profile:profiles!reported_by (
            id,
            full_name,
            email
          )
        `)
        .eq('order_items.vendor_id', vendorId)
        .order(sort_by, { ascending: sort_order === 'asc' })
        .range(offset, offset + limit - 1)

      // Apply filters
      if (status) {
        query = query.eq('status', status)
      }
      if (issue_type) {
        query = query.eq('issue_type', issue_type)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('❌ OrderIssueService.getVendorIssues - Database error:', error)
        return {
          success: false,
            code: ERROR_CODES.ISSUE_FETCH_FAILED,
          data: null,
          error: error.message || 'Failed to fetch vendor issues'
        }
      }

      console.log('✅ OrderIssueService.getVendorIssues - Issues fetched successfully')
      return {
        success: true,
        message: data.length === 0 ? MESSAGES.NO_ISSUES_FOUND : MESSAGES.ISSUES_RETRIEVED,
        data: {
          issues: data || [],
          pagination: {
            page: page,
            limit: limit,
            total: count,
            total_pages: count ? Math.ceil(count / limit) : 0
          }
        },
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.getVendorIssues - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_FETCH_FAILED,
        data: null,
        error: 'An unexpected error occurred while fetching vendor issues'
      }
    }
  },

  /**
   * Get issue details
   * @param {string} issueId - Issue ID
   * @returns {Object} Result with issue data
   */
  async getIssueDetails(issueId) {
    console.log('🔍 OrderIssueService.getIssueDetails - Fetching issue:', issueId)

    try {
      if (!issueId) {
        return {
          success: false,
          code: ERROR_CODES.MISSING_REQUIRED_FIELDS,
          data: null,
          error: 'Issue ID is required'
        }
      }

      const { data, error } = await supabase
        .from('order_issues')
        .select(`
          *,
          orders (
            id,
            order_number,
            order_status,
            total_amount,
            user_id,
            profiles (
              full_name,
              email
            )
          ),
          order_items (
            id,
            product_title,
            quantity,
            total_price,
            vendor_id,
            shops (
              shop_name,
              user_id
            )
          ),
          reported_by_profile:profiles!reported_by (
            id,
            full_name,
            email
          ),
          assigned_to_profile:profiles!assigned_to (
            id,
            full_name,
            email
          ),
          resolved_by_profile:profiles!resolved_by (
            id,
            full_name,
            email
          )
        `)
        .eq('id', issueId)
        .single()

      if (error) {
        console.error('❌ OrderIssueService.getIssueDetails - Database error:', error)
        return {
          success: false,
            code: ERROR_CODES.ISSUE_FETCH_FAILED,
          data: null,
          error: error.message || 'Failed to fetch issue details'
        }
      }

      console.log('✅ OrderIssueService.getIssueDetails - Issue fetched successfully')
      return {
        success: true,
        message: data.length === 0 ? MESSAGES.NO_ISSUES_FOUND : MESSAGES.ISSUES_RETRIEVED,
        data: data,
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.getIssueDetails - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_FETCH_FAILED,
        data: null,
        error: 'An unexpected error occurred while fetching issue details'
      }
    }
  },

  /**
   * Add issue comment/update
   * @param {string} issueId - Issue ID
   * @param {Object} commentData - Comment data
   * @returns {Object} Result with success/error status
   */
  async addIssueComment(issueId, commentData) {
    console.log('💬 OrderIssueService.addIssueComment - Adding comment:', { issueId, commentData })

    try {
      if (!issueId || !commentData.comment) {
        return {
          success: false,
            code: ERROR_CODES.MISSING_REQUIRED_FIELDS,
          data: null,
          error: 'Issue ID and comment are required'
        }
      }

      // Get current admin notes
      const { data: currentIssue } = await supabase
        .from('order_issues')
        .select('admin_notes')
        .eq('id', issueId)
        .single()

      const existingNotes = currentIssue?.admin_notes || []
      const newNote = {
        id: crypto.randomUUID(),
        comment: commentData.comment.trim(),
        added_by: commentData.added_by,
        added_at: new Date().toISOString(),
        is_internal: commentData.is_internal || false
      }

      const updatedNotes = [...existingNotes, newNote]

      const { data, error } = await supabase
        .from('order_issues')
        .update({
          admin_notes: updatedNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', issueId)
        .select()

      if (error) {
        console.error('❌ OrderIssueService.addIssueComment - Database error:', error)
        return {
          success: false,
        code: ERROR_CODES.ISSUE_UPDATE_FAILED,
          data: null,
          error: error.message || 'Failed to add issue comment'
        }
      }

      console.log('✅ OrderIssueService.addIssueComment - Comment added successfully')
      return {
        success: true,
        message: MESSAGES.ISSUE_COMMENT_ADDED,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.addIssueComment - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_UPDATE_FAILED,
        data: null,
        error: 'An unexpected error occurred while adding issue comment'
      }
    }
  },

  /**
   * Get issue analytics
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getIssueAnalytics(filters = {}) {
    console.log('📊 OrderIssueService.getIssueAnalytics - Fetching issue analytics')

    try {
      const { date_from, date_to, vendor_id } = filters

      let query = supabase
        .from('order_issues')
        .select(`
          issue_type,
          status,
          priority,
          created_at,
          resolved_at,
          order_items (
            vendor_id
          )
        `)

      // Apply filters
      if (date_from) {
        query = query.gte('created_at', date_from)
      }
      if (date_to) {
        query = query.lte('created_at', date_to)
      }
      if (vendor_id) {
        query = query.eq('order_items.vendor_id', vendor_id)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ OrderIssueService.getIssueAnalytics - Database error:', error)
        return {
          success: false,
            code: ERROR_CODES.ISSUE_ANALYTICS_FETCH_FAILED,
          data: null,
          error: error.message || 'Failed to fetch issue analytics'
        }
      }

      // Process analytics data
      const analytics = {
        total_issues: data.length,
        by_type: {},
        by_status: {},
        by_priority: {},
        resolution_rate: 0,
        average_resolution_time: 0
      }

      let resolvedIssues = 0
      let totalResolutionTime = 0

      data.forEach(issue => {
        // Group by issue type
        analytics.by_type[issue.issue_type] = 
          (analytics.by_type[issue.issue_type] || 0) + 1

        // Group by status
        analytics.by_status[issue.status] = 
          (analytics.by_status[issue.status] || 0) + 1

        // Group by priority
        analytics.by_priority[issue.priority] = 
          (analytics.by_priority[issue.priority] || 0) + 1

        // Calculate resolution metrics
        if (issue.status === ISSUE_STATUS.RESOLVED && issue.resolved_at) {
          resolvedIssues++
          const createdDate = new Date(issue.created_at)
          const resolvedDate = new Date(issue.resolved_at)
          const resolutionTime = (resolvedDate - createdDate) / (1000 * 60 * 60 * 24) // days
          totalResolutionTime += resolutionTime
        }
      })

      // Calculate rates
      analytics.resolution_rate = data.length > 0 ? (resolvedIssues / data.length) * 100 : 0
      analytics.average_resolution_time = resolvedIssues > 0 ? totalResolutionTime / resolvedIssues : 0

      console.log('✅ OrderIssueService.getIssueAnalytics - Analytics calculated successfully')
      return {
        success: true,
        message: MESSAGES.ISSUE_ANALYTICS_RETRIEVED,
        data: analytics,
        error: null
      }

    } catch (error) {
      console.error('❌ OrderIssueService.getIssueAnalytics - Unexpected error:', error)
      return {
        success: false,
        code: ERROR_CODES.ISSUE_ANALYTICS_FETCH_FAILED,
        data: null,
        error: 'An unexpected error occurred while calculating issue analytics'
      }
    }
  }
}
