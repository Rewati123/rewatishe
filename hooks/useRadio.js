/**
 * useRadio Hook
 * 
 * Custom hook for accessing radio.sheconomy.in functionality
 * Provides easy access to radio service methods and state
 */

import { useState, useEffect, useCallback } from 'react';
import radioService from '@/lib/services/radio-service';

export const useRadio = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [currentShow, setCurrentShow] = useState(null);
  const [listenerCount, setListenerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeRadio = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Get current status
        const status = radioService.getStatus();
        setIsConnected(status.connected);

        // Load initial data
        const [show, count] = await Promise.all([
          radioService.getCurrentShow(),
          radioService.getListenerCount()
        ]);

        setCurrentShow(show);
        setListenerCount(count);
      } catch (err) {
        setError(err.message);
        console.error('Failed to initialize radio:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeRadio();

    // Listen for radio service events
    const unsubscribe = radioService.addEventListener((event) => {
      switch (event.event) {
        case 'connected':
          setIsConnected(true);
          setError(null);
          break;
        case 'disconnected':
          setIsConnected(false);
          break;
        case 'show-changed':
          setCurrentShow(event.data);
          break;
        default:
          break;
      }
    });

    return unsubscribe;
  }, []);

  // Connect to radio.sheconomy.in
  const connect = useCallback(async () => {
    try {
      setError(null);
      const result = await radioService.connect();
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Disconnect from radio service
  const disconnect = useCallback(() => {
    radioService.disconnect();
  }, []);

  // Get stream URL for playback
  const getStreamUrl = useCallback(async (quality = 'high') => {
    try {
      return await radioService.getStreamUrl(quality);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Get radio schedule
  const getSchedule = useCallback(async () => {
    try {
      return await radioService.getSchedule();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Request a song
  const requestSong = useCallback(async (songData) => {
    try {
      return await radioService.requestSong(songData);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Refresh current show information
  const refreshCurrentShow = useCallback(async () => {
    try {
      const show = await radioService.getCurrentShow();
      setCurrentShow(show);
      return show;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Refresh listener count
  const refreshListenerCount = useCallback(async () => {
    try {
      const count = await radioService.getListenerCount();
      setListenerCount(count);
      return count;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  return {
    // State
    isConnected,
    currentShow,
    listenerCount,
    isLoading,
    error,

    // Actions
    connect,
    disconnect,
    getStreamUrl,
    getSchedule,
    requestSong,
    refreshCurrentShow,
    refreshListenerCount,

    // Utilities
    service: radioService
  };
};

export default useRadio;
