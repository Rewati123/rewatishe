/**
 * Radio Database Service
 * Connects to sheconomy_radio_db MCP server for all radio data
 */

import { createClient } from '@supabase/supabase-js';

class RadioDbService {
  constructor() {
    // Connect to sheconomy_radio_db via MCP
    this.supabase = createClient(
      'https://gstjursgxihywtsuyqea.supabase.co',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdzdGp1cnNneGloeXd0c3V5cWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDcyOTM0NTIsImV4cCI6MjA2Mjg2OTQ1Mn0.w59W0uEdQpj8fbuUhvy0o8dvwzqa0b4_rtuGGvsIJac'
    );
    
    this.isConnected = false;
    this.listeners = new Set();
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
  }

  /**
   * Initialize connection to radio database
   */
  async connect() {
    try {
      // Test connection by fetching a simple query
      const { data, error } = await this.supabase
        .from('programs')
        .select('count')
        .limit(1);

      if (error) {
        console.warn('Radio DB connection failed:', error);
        this.isConnected = false;
        return { success: false, error: error.message };
      }

      this.isConnected = true;
      this.notifyListeners('connected', { status: 'connected' });
      console.log('Successfully connected to sheconomy_radio_db');
      return { success: true, message: 'Connected to radio database' };
    } catch (error) {
      console.error('Database connection error:', error);
      this.isConnected = false;
      return { success: false, error: error.message };
    }
  }

  /**
   * Get featured programs from database
   */
  async getFeaturedPrograms(limit = 10) {
    try {
      const cacheKey = `featured_programs_${limit}`;
      if (this.getFromCache(cacheKey)) {
        return this.getFromCache(cacheKey);
      }

      const { data, error } = await this.supabase
        .from('programs')
        .select(`
          id,
          title,
          host,
          description,
          duration,
          category,
          image_url,
          audio_url,
          language,
          featured,
          published_at,
          created_at,
          program_stats (
            play_count
          )
        `)
        .eq('featured', true)
        .order('published_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      const programs = data || [];
      this.setCache(cacheKey, programs);
      return programs;
    } catch (error) {
      console.error('Error fetching featured programs:', error);
      return [];
    }
  }

  /**
   * Get all programs with pagination
   */
  async getPrograms(page = 1, limit = 20, category = null) {
    try {
      const offset = (page - 1) * limit;
      const cacheKey = `programs_${page}_${limit}_${category}`;
      
      if (this.getFromCache(cacheKey)) {
        return this.getFromCache(cacheKey);
      }

      let query = this.supabase
        .from('programs')
        .select(`
          id,
          title,
          host,
          description,
          duration,
          category,
          image_url,
          audio_url,
          language,
          featured,
          published_at,
          program_stats (
            play_count
          )
        `)
        .order('published_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;

      if (error) throw error;

      const programs = data || [];
      this.setCache(cacheKey, programs);
      return programs;
    } catch (error) {
      console.error('Error fetching programs:', error);
      return [];
    }
  }

  /**
   * Get current live streams
   */
  async getLiveStreams() {
    try {
      const cacheKey = 'live_streams';
      if (this.getFromCache(cacheKey, 30000)) { // 30 second cache for live data
        return this.getFromCache(cacheKey);
      }

      const { data, error } = await this.supabase
        .from('live_streams')
        .select(`
          id,
          title,
          description,
          host_id,
          thumbnail_url,
          stream_url,
          status,
          viewer_count,
          category,
          started_at,
          scheduled_start,
          is_featured
        `)
        .in('status', ['live', 'scheduled'])
        .order('started_at', { ascending: false });

      if (error) throw error;

      const streams = data || [];
      this.setCache(cacheKey, streams, 30000);
      return streams;
    } catch (error) {
      console.error('Error fetching live streams:', error);
      return [];
    }
  }

  /**
   * Get current live stream (main radio stream)
   */
  async getCurrentLiveStream() {
    try {
      const { data, error } = await this.supabase
        .from('live_streams')
        .select(`
          id,
          title,
          description,
          host_id,
          thumbnail_url,
          stream_url,
          status,
          viewer_count,
          category,
          started_at
        `)
        .eq('status', 'live')
        .order('started_at', { ascending: false })
        .limit(1);

      if (error) throw error;

      return data && data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error('Error fetching current live stream:', error);
      return null;
    }
  }

  /**
   * Get upcoming broadcasts/schedule
   */
  async getUpcomingBroadcasts(limit = 10) {
    try {
      const cacheKey = `upcoming_broadcasts_${limit}`;
      if (this.getFromCache(cacheKey)) {
        return this.getFromCache(cacheKey);
      }

      const { data, error } = await this.supabase
        .from('broadcasts')
        .select(`
          id,
          title,
          description,
          scheduled_for,
          duration,
          status,
          thumbnail_url,
          program_id,
          programs (
            title,
            host,
            category
          )
        `)
        .gte('scheduled_for', new Date().toISOString())
        .eq('status', 'scheduled')
        .order('scheduled_for', { ascending: true })
        .limit(limit);

      if (error) throw error;

      const broadcasts = data || [];
      this.setCache(cacheKey, broadcasts);
      return broadcasts;
    } catch (error) {
      console.error('Error fetching upcoming broadcasts:', error);
      return [];
    }
  }

  /**
   * Get program categories
   */
  async getCategories() {
    try {
      const cacheKey = 'categories';
      if (this.getFromCache(cacheKey)) {
        return this.getFromCache(cacheKey);
      }

      const { data, error } = await this.supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;

      const categories = data || [];
      this.setCache(cacheKey, categories);
      return categories;
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  }

  /**
   * Get podcasts
   */
  async getPodcasts(limit = 20, category_id = null) {
    try {
      const cacheKey = `podcasts_${limit}_${category_id}`;
      if (this.getFromCache(cacheKey)) {
        return this.getFromCache(cacheKey);
      }

      let query = this.supabase
        .from('podcasts')
        .select(`
          id,
          title,
          description,
          host,
          image_url,
          audio_url,
          duration,
          featured,
          language,
          published_at,
          categories (
            name,
            description
          ),
          podcast_stats (
            play_count
          )
        `)
        .order('published_at', { ascending: false })
        .limit(limit);

      if (category_id) {
        query = query.eq('category_id', category_id);
      }

      const { data, error } = await query;

      if (error) throw error;

      const podcasts = data || [];
      this.setCache(cacheKey, podcasts);
      return podcasts;
    } catch (error) {
      console.error('Error fetching podcasts:', error);
      return [];
    }
  }

  /**
   * Get total listener count (sum of all live stream viewers)
   */
  async getListenerCount() {
    try {
      const { data, error } = await this.supabase
        .from('live_streams')
        .select('viewer_count')
        .eq('status', 'live');

      if (error) throw error;

      const totalViewers = (data || []).reduce((total, stream) => {
        return total + (stream.viewer_count || 0);
      }, 0);

      return Math.max(totalViewers, 100); // Minimum 100 for demo
    } catch (error) {
      console.error('Error fetching listener count:', error);
      return 100; // Fallback count
    }
  }

  /**
   * Update program play count
   */
  async incrementPlayCount(programId) {
    try {
      const { error } = await this.supabase.rpc('increment_play_count', {
        program_id: programId
      });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error incrementing play count:', error);
      return false;
    }
  }

  /**
   * Cache management
   */
  setCache(key, data, ttl = this.cacheTimeout) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  getFromCache(key, customTtl = null) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const ttl = customTtl || cached.ttl;
    if (Date.now() - cached.timestamp > ttl) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  clearCache() {
    this.cache.clear();
  }

  /**
   * Event listeners for real-time updates
   */
  addEventListener(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(event, data) {
    this.listeners.forEach(callback => {
      try {
        callback({ event, data, timestamp: Date.now() });
      } catch (error) {
        console.warn('Radio DB listener error:', error);
      }
    });
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      dbUrl: 'sheconomy_radio_db (MCP)',
      cacheSize: this.cache.size
    };
  }

  /**
   * Disconnect and cleanup
   */
  disconnect() {
    this.isConnected = false;
    this.clearCache();
    this.notifyListeners('disconnected', { status: 'disconnected' });
  }
}

// Create singleton instance
const radioDbService = new RadioDbService();

// Auto-connect on module load
radioDbService.connect().then(result => {
  console.log('Radio DB service initialization:', result);
});

export default radioDbService;
