import { supabase } from '@/lib/supabase'
import { SupabaseStorageService } from './supabase-storage-service'

/**
 * User Service
 * Service for fetching real users from Supabase
 */
export class UserService {
  /**
   * Get user suggestions for follow
   */


    static processUserAvatars(users) {
    return users.map(user => ({
      ...user,
      avatar_url: user.avatar_path
        ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.avatar_path}`
        : user.avatar_url
    }))
  }
static async getUserSuggestions(currentUserId, limit = 10) {
  try {
    // Step 0: Fetch current user's profile for context (location, interests)
    const { data: me } = await supabase
      .from('profiles')
      .select('id, location, business_name, industry')
      .eq('id', currentUserId)
      .single()

    // Step 1: Get list of already followed users
    const { data: followingData, error: followError } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', currentUserId)
      .eq('status', 'active');

    if (followError && followError.code !== 'PGRST116') throw followError;

    const followedIds = followingData?.map(f => f.following_id) || [];

    // Step 2: Query candidate users with filters (role in V/C, female only)
    // Build a base query; apply gender filter with fallbacks (text or boolean)
    const baseSelect = () => supabase
      .from('profiles')
      .select(`
        id,
        username,
        full_name,
        avatar_url,
        occupation,
        business_name,
        location,
        bio,
        is_verified,
        follower_count,
        following_count,
        role,
        gender,
        created_at
      `)
      .neq('id', currentUserId)
      .in('role', ['U', 'V'])
      .eq('is_active', true)

    const exec = (q) => q
      .order('created_at', { ascending: false })
      .limit(Math.max(limit * 3, 50))

    let candidates = []
    // Filter by gender boolean true (as per requirement)
    let { data, error } = await exec(baseSelect().eq('gender', true))

    // Skip is_active filter since column may not exist
    // if (!error) {
    //   try {
    //     const withActive = await exec(baseSelect().eq('gender', 'female').eq('is_verified', true).in('role', ['C','V']).eq('is_active', true))
    //     if (!withActive.error && Array.isArray(withActive.data)) data = withActive.data
    //   } catch {}
    // }

    if (error) throw error;
    candidates = data || [];

    if (followedIds.length > 0) {
      const followedSet = new Set(followedIds)
      candidates = candidates.filter(u => !followedSet.has(u.id))
    }

    const processedCandidates = candidates?.map(user => ({
      ...user,
      avatar_url: user.avatar_url || '/placeholder.svg'
    })) || [];

    if (processedCandidates.length === 0) {
      return { success: true, data: [] };
    }

    const candidateIds = processedCandidates.map(u => u.id);

    // Step 3: Build mutual connections context
    const { data: myConnRows } = await supabase
      .from('connections')
      .select('sender_id,receiver_id,status')
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`);

    const myConnSet = new Set(
      (myConnRows || []).map(r => (r.sender_id === currentUserId ? r.receiver_id : r.sender_id))
    );

    // Fetch mutuals in batch: candidate -> my connections
    const { data: mutualA } = await supabase
      .from('connections')
      .select('sender_id,receiver_id')
      .in('sender_id', candidateIds)
      .in('receiver_id', Array.from(myConnSet));

    const { data: mutualB } = await supabase
      .from('connections')
      .select('sender_id,receiver_id')
      .in('receiver_id', candidateIds)
      .in('sender_id', Array.from(myConnSet));

    const mutualCounts = new Map();
    ;(mutualA || []).forEach(r => {
      mutualCounts.set(r.sender_id, (mutualCounts.get(r.sender_id) || 0) + 1);
    });
    ;(mutualB || []).forEach(r => {
      mutualCounts.set(r.receiver_id, (mutualCounts.get(r.receiver_id) || 0) + 1);
    });

    // Step 3.5: Fetch experience data for current user and candidates
    const norm = (s) => (typeof s === 'string' ? s.trim().toLowerCase() : '')
    const yearsBetween = (start, end) => {
      try {
        const s = start ? new Date(start) : null
        const e = end ? new Date(end) : new Date()
        if (!s) return 0
        const diff = (e - s) / (1000 * 60 * 60 * 24 * 365)
        return Math.max(0, diff)
      } catch { return 0 }
    }

    const { data: myExpRows } = await supabase
      .from('experiences')
      .select('company_name, industry, start_date, end_date, is_current')
      .eq('user_id', currentUserId)
      .limit(50)

    const myCompanies = new Set((myExpRows || []).map(r => norm(r.company_name)).filter(Boolean))
    if (me?.business_name) myCompanies.add(norm(me.business_name))
    const myIndustries = new Set((myExpRows || []).map(r => norm(r.industry)).filter(Boolean))
    if (me?.industry) myIndustries.add(norm(me.industry))
    const myYears = (myExpRows || []).reduce((acc, r) => acc + yearsBetween(r.start_date, r.is_current ? null : r.end_date), 0)

    const { data: expRows } = await supabase
      .from('experiences')
      .select('user_id, company_name, industry, start_date, end_date, is_current')
      .in('user_id', candidateIds)
      .limit(1000)

    const expByUser = new Map()
    ;(expRows || []).forEach(r => {
      if (!expByUser.has(r.user_id)) expByUser.set(r.user_id, [])
      expByUser.get(r.user_id).push(r)
    })

    // Step 4: Score candidates (AI-like heuristic with mutuals, location, company, experience)
    const myLocation = (me?.location || '').toLowerCase();

    const scored = processedCandidates.map(u => {
      let score = 0;
      const mutual = mutualCounts.get(u.id) || 0;
      if (mutual > 0) score += Math.min(30, mutual * 10);

      // Follower count influence (log scaled)
      const fc = Number(u.follower_count || 0);
      if (fc > 0) score += Math.min(15, Math.log10(fc + 1) * 5);

      // Location similarity boost
      if (myLocation && u.location) {
        const loc = String(u.location).toLowerCase();
        if (loc && myLocation && loc === myLocation) score += 15;
        else if (loc && myLocation && (loc.includes(myLocation) || myLocation.includes(loc))) score += 8;
      }

      // Company/Industry similarity
      const rows = expByUser.get(u.id) || []
      const candCompanies = new Set(rows.map(r => norm(r.company_name)).filter(Boolean))
      const candIndustries = new Set(rows.map(r => norm(r.industry)).filter(Boolean))
      if (u.business_name) candCompanies.add(norm(u.business_name))

      // Current company strong match
      const currentRow = rows.find(r => r.is_current)
      if (currentRow && myCompanies.has(norm(currentRow.company_name))) score += 20

      // Any past company overlap
      const companyOverlap = [...candCompanies].some(c => myCompanies.has(c))
      if (companyOverlap) score += 12

      // Industry overlap
      const industryOverlap = [...candIndustries].some(i => myIndustries.has(i))
      if (industryOverlap) score += 8

      // Experience similarity (years)
      const candYears = rows.reduce((acc, r) => acc + yearsBetween(r.start_date, r.is_current ? null : r.end_date), 0)
      const yearsDiff = Math.abs((myYears || 0) - candYears)
      if (candYears > 0) {
        if (yearsDiff <= 1) score += 6
        else if (yearsDiff <= 3) score += 4
        else if (yearsDiff <= 5) score += 2
      }

      return { ...u, score, mutualConnections: mutual };
    });

    // Sort by score desc, then follower_count desc
    const sorted = scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.follower_count || 0) - (a.follower_count || 0);
    });

    const finalList = sorted.slice(0, limit).map(({ score, mutualConnections, ...rest }) => ({
      ...rest,
      ai_score: score,
      mutual_connections: mutualConnections
    }));

    return {
      success: true,
      data: finalList
    };

  } catch (error) {
    const errorMessage = error?.message || error?.toString() || 'Failed to fetch user suggestions'

    // Silent error handling for stream conflicts

    return {
      success: false,
      error: errorMessage,
      data: []
    };
  }
}


  /**
   * Get verified users
   */
  static async getVerifiedUsers(limit = 12) {
    try {
      const { data: users, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          is_verified,
          follower_count,
          following_count,
          created_at
        `)
        .eq('is_verified', true)
        .order('follower_count', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: UserService.processUserAvatars(users)
      }
    } catch (error) {
      console.error('Error fetching verified users:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to fetch verified users',
        data: []
      }
    }
  }

  /**
   * Get business users
   */
  static async getBusinessUsers(limit = 12) {
    try {
      const { data: users, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          is_verified,
          follower_count,
          following_count,
          created_at
        `)
        .not('business_name', 'is', null)
        .order('follower_count', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: UserService.processUserAvatars(users)
      }
    } catch (error) {
      console.error('Error fetching business users:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to fetch business users',
        data: []
      }
    }
  }

  /**
   * Search users
   */
  static async searchUsers(query, filters = {}, limit = 20) {
    try {
      let queryBuilder = supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          is_verified,
          follower_count,
          following_count,
          created_at
        `)
        // .eq('is_active', true) // Column may not exist

      // Apply search query
      if (query && query.trim()) {
        const searchTerm = `%${query.trim()}%`
        queryBuilder = queryBuilder.or(`username.ilike.${searchTerm},full_name.ilike.${searchTerm},business_name.ilike.${searchTerm},occupation.ilike.${searchTerm}`)
      }

      // Apply filters
      if (filters.verified) {
        queryBuilder = queryBuilder.eq('is_verified', true)
      }

      if (filters.hasBusiness) {
        queryBuilder = queryBuilder.not('business_name', 'is', null)
      }

      if (filters.location) {
        queryBuilder = queryBuilder.ilike('location', `%${filters.location}%`)
      }

      // Apply sorting
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'followers':
            queryBuilder = queryBuilder.order('follower_count', { ascending: false })
            break
          case 'newest':
            queryBuilder = queryBuilder.order('created_at', { ascending: false })
            break
          case 'name':
            queryBuilder = queryBuilder.order('full_name', { ascending: true })
            break
          default:
            queryBuilder = queryBuilder.order('created_at', { ascending: false })
            break
        }
      } else {
        queryBuilder = queryBuilder.order('created_at', { ascending: false })
      }

      const { data: users, error } = await queryBuilder.limit(limit)

      if (error) throw error

      return {
        success: true,
        data: UserService.processUserAvatars(users)
      }
    } catch (error) {
      console.error('Error searching users:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to search users',
        data: []
      }
    }
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId) {
    try {
      const { data: user, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          website,
          is_verified,
          follower_count,
          following_count,
          post_count,
          created_at,
          updated_at
        `)
        .eq('id', userId)
        .single()

      if (error) throw error

      return {
        success: true,
        data: user
      }
    } catch (error) {
      console.error('Error fetching user:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to fetch user',
        data: null
      }
    }
  }

  /**
   * Get trending users
   */
  static async getTrendingUsers(limit = 12) {
    try {
      const { data: users, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          is_verified,
          follower_count,
          following_count,
          created_at
        `)
        // .eq('is_active', true) // Column may not exist
        .gt('follower_count', 10)
        .order('follower_count', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: UserService.processUserAvatars(users)
      }
    } catch (error) {
      console.error('Error fetching trending users:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to fetch trending users',
        data: []
      }
    }
  }

  /**
   * Get users by location
   */
  static async getUsersByLocation(location, limit = 12) {
    try {
      const { data: users, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          full_name,
          avatar_url,
          occupation,
          business_name,
          location,
          bio,
          is_verified,
          follower_count,
          following_count,
          created_at
        `)
        .ilike('location', `%${location}%`)
        // .eq('is_active', true) // Column may not exist
        .order('follower_count', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: UserService.processUserAvatars(users)
      }
    } catch (error) {
      console.error('Error fetching users by location:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      return {
        success: false,
        error: error.message || 'Failed to fetch users by location',
        data: []
      }
    }
  }

  /**
   * Get user connections count
   */
  static async getUserConnectionsCount(userId) {
    try {
      // Get followers count
      const { count: followersCount, error: followersError } = await supabase
        .from('connections')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', userId)

      if (followersError) throw followersError

      // Get following count
      const { count: followingCount, error: followingError } = await supabase
        .from('connections')
        .select('*', { count: 'exact', head: true })
        .eq('sender_id', userId)

      if (followingError) throw followingError

      return {
        success: true,
        data: {
          followersCount: followersCount || 0,
          followingCount: followingCount || 0
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to fetch user connections count',
        data: { followersCount: 0, followingCount: 0 }
      }
    }
  }

  /**
   * Process user avatar URLs to use Supabase storage
   */
  static processUserAvatars(users) {
    return users?.map(user => ({
      ...user,
      avatar_url: user.avatar_url || '/placeholder.svg'
    })) || []
  }
}

export default UserService
