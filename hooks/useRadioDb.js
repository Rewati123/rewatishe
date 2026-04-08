/**
 * useRadioDb Hook
 * 
 * Custom hook for accessing sheconomy_radio_db data
 * Replaces external API calls with database queries
 */

import { useState, useEffect, useCallback } from 'react';
import radioDbService from '@/lib/services/radio-db-service';

export const useRadioDb = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [programs, setPrograms] = useState([]);
  const [featuredPrograms, setFeaturedPrograms] = useState([]);
  const [liveStreams, setLiveStreams] = useState([]);
  const [currentLiveStream, setCurrentLiveStream] = useState(null);
  const [upcomingBroadcasts, setUpcomingBroadcasts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [listenerCount, setListenerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeRadioDb = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Get current status
        const status = radioDbService.getStatus();
        setIsConnected(status.connected);

        // Load initial data in parallel
        const [
          featuredData,
          programsData,
          liveData,
          currentLive,
          broadcastsData,
          categoriesData,
          podcastsData,
          count
        ] = await Promise.allSettled([
          radioDbService.getFeaturedPrograms(6),
          radioDbService.getPrograms(1, 12),
          radioDbService.getLiveStreams(),
          radioDbService.getCurrentLiveStream(),
          radioDbService.getUpcomingBroadcasts(5),
          radioDbService.getCategories(),
          radioDbService.getPodcasts(10),
          radioDbService.getListenerCount()
        ]);

        // Set data from resolved promises
        if (featuredData.status === 'fulfilled') setFeaturedPrograms(featuredData.value);
        if (programsData.status === 'fulfilled') setPrograms(programsData.value);
        if (liveData.status === 'fulfilled') setLiveStreams(liveData.value);
        if (currentLive.status === 'fulfilled') setCurrentLiveStream(currentLive.value);
        if (broadcastsData.status === 'fulfilled') setUpcomingBroadcasts(broadcastsData.value);
        if (categoriesData.status === 'fulfilled') setCategories(categoriesData.value);
        if (podcastsData.status === 'fulfilled') setPodcasts(podcastsData.value);
        if (count.status === 'fulfilled') setListenerCount(count.value);

      } catch (err) {
        setError(err.message);
        console.error('Failed to initialize radio database:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeRadioDb();

    // Listen for database service events
    const unsubscribe = radioDbService.addEventListener((event) => {
      switch (event.event) {
        case 'connected':
          setIsConnected(true);
          setError(null);
          break;
        case 'disconnected':
          setIsConnected(false);
          break;
        default:
          break;
      }
    });

    return unsubscribe;
  }, []);

  // Connect to database
  const connect = useCallback(async () => {
    try {
      setError(null);
      const result = await radioDbService.connect();
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Disconnect from database
  const disconnect = useCallback(() => {
    radioDbService.disconnect();
  }, []);

  // Load featured programs
  const loadFeaturedPrograms = useCallback(async (limit = 6) => {
    try {
      setError(null);
      const data = await radioDbService.getFeaturedPrograms(limit);
      setFeaturedPrograms(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load programs with pagination
  const loadPrograms = useCallback(async (page = 1, limit = 12, category = null) => {
    try {
      setError(null);
      const data = await radioDbService.getPrograms(page, limit, category);
      if (page === 1) {
        setPrograms(data);
      } else {
        setPrograms(prev => [...prev, ...data]);
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load live streams
  const loadLiveStreams = useCallback(async () => {
    try {
      setError(null);
      const data = await radioDbService.getLiveStreams();
      setLiveStreams(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load current live stream
  const loadCurrentLiveStream = useCallback(async () => {
    try {
      setError(null);
      const data = await radioDbService.getCurrentLiveStream();
      setCurrentLiveStream(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load upcoming broadcasts
  const loadUpcomingBroadcasts = useCallback(async (limit = 5) => {
    try {
      setError(null);
      const data = await radioDbService.getUpcomingBroadcasts(limit);
      setUpcomingBroadcasts(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load categories
  const loadCategories = useCallback(async () => {
    try {
      setError(null);
      const data = await radioDbService.getCategories();
      setCategories(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Load podcasts
  const loadPodcasts = useCallback(async (limit = 10, categoryId = null) => {
    try {
      setError(null);
      const data = await radioDbService.getPodcasts(limit, categoryId);
      setPodcasts(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Refresh listener count
  const refreshListenerCount = useCallback(async () => {
    try {
      setError(null);
      const count = await radioDbService.getListenerCount();
      setListenerCount(count);
      return count;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Increment play count for a program
  const incrementPlayCount = useCallback(async (programId) => {
    try {
      await radioDbService.incrementPlayCount(programId);
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Refresh all data
  const refreshAll = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      await Promise.all([
        loadFeaturedPrograms(),
        loadPrograms(),
        loadLiveStreams(),
        loadCurrentLiveStream(),
        loadUpcomingBroadcasts(),
        loadCategories(),
        loadPodcasts(),
        refreshListenerCount()
      ]);

      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [
    loadFeaturedPrograms,
    loadPrograms,
    loadLiveStreams,
    loadCurrentLiveStream,
    loadUpcomingBroadcasts,
    loadCategories,
    loadPodcasts,
    refreshListenerCount
  ]);

  // Clear cache
  const clearCache = useCallback(() => {
    radioDbService.clearCache();
  }, []);

  return {
    // State
    isConnected,
    programs,
    featuredPrograms,
    liveStreams,
    currentLiveStream,
    upcomingBroadcasts,
    categories,
    podcasts,
    listenerCount,
    isLoading,
    error,

    // Actions
    connect,
    disconnect,
    loadFeaturedPrograms,
    loadPrograms,
    loadLiveStreams,
    loadCurrentLiveStream,
    loadUpcomingBroadcasts,
    loadCategories,
    loadPodcasts,
    refreshListenerCount,
    incrementPlayCount,
    refreshAll,
    clearCache,

    // Utilities
    service: radioDbService
  };
};

export default useRadioDb;
