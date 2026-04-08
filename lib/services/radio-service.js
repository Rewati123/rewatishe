/**
 * Radio Service for connecting to radio.sheconomy.in
 * Handles streaming, metadata, and radio station management
 */

class RadioService {
  constructor() {
    this.baseUrl = 'https://radio.sheconomy.in';
    this.currentStream = null;
    this.isConnected = false;
    this.listeners = new Set();
    this.metadata = {
      currentShow: null,
      isLive: false,
      listeners: 0,
      quality: 'high'
    };
  }

  /**
   * Connect to radio.sheconomy.in stream
   */
  async connect() {
    try {
      console.log('Connecting to radio.sheconomy.in...');
      
      // Check if radio.sheconomy.in is available
      const response = await fetch(`${this.baseUrl}/api/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        this.isConnected = true;
        this.notifyListeners('connected', { status: 'connected' });
        console.log('Successfully connected to radio.sheconomy.in');
        return { success: true, message: 'Connected to radio stream' };
      } else {
        throw new Error(`Failed to connect: ${response.status}`);
      }
    } catch (error) {
      console.warn('Radio service connection failed:', error);
      // Fallback to local radio functionality
      this.isConnected = false;
      return { success: false, message: 'Using offline mode', error: error.message };
    }
  }

  /**
   * Get current playing information from radio.sheconomy.in
   */
  async getCurrentShow() {
    if (!this.isConnected) {
      return this.getFallbackShow();
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/current-show`);
      if (response.ok) {
        const data = await response.json();
        this.metadata.currentShow = data;
        this.notifyListeners('show-changed', data);
        return data;
      }
    } catch (error) {
      console.warn('Failed to fetch current show:', error);
    }

    return this.getFallbackShow();
  }

  /**
   * Get live stream URL from radio.sheconomy.in
   */
  async getStreamUrl(quality = 'high') {
    if (!this.isConnected) {
      return this.getFallbackStreamUrl();
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/stream-url?quality=${quality}`);
      if (response.ok) {
        const data = await response.json();
        return data.streamUrl;
      }
    } catch (error) {
      console.warn('Failed to get stream URL:', error);
    }

    return this.getFallbackStreamUrl();
  }

  /**
   * Get radio schedule from radio.sheconomy.in
   */
  async getSchedule() {
    if (!this.isConnected) {
      return this.getFallbackSchedule();
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/schedule`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.warn('Failed to fetch schedule:', error);
    }

    return this.getFallbackSchedule();
  }

  /**
   * Get listener count from radio.sheconomy.in
   */
  async getListenerCount() {
    if (!this.isConnected) {
      return Math.floor(Math.random() * 500) + 100; // Fallback random count
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/listeners`);
      if (response.ok) {
        const data = await response.json();
        this.metadata.listeners = data.count;
        return data.count;
      }
    } catch (error) {
      console.warn('Failed to get listener count:', error);
    }

    return Math.floor(Math.random() * 500) + 100;
  }

  /**
   * Request a song on radio.sheconomy.in
   */
  async requestSong(songData) {
    if (!this.isConnected) {
      return { success: false, message: 'Radio service not connected' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/request-song`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(songData),
      });

      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.warn('Failed to request song:', error);
    }

    return { success: false, message: 'Failed to submit song request' };
  }

  /**
   * Add event listener for radio events
   */
  addEventListener(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notify all listeners of radio events
   */
  notifyListeners(event, data) {
    this.listeners.forEach(callback => {
      try {
        callback({ event, data, timestamp: Date.now() });
      } catch (error) {
        console.warn('Radio listener error:', error);
      }
    });
  }

  /**
   * Disconnect from radio service
   */
  disconnect() {
    this.isConnected = false;
    this.currentStream = null;
    this.notifyListeners('disconnected', { status: 'disconnected' });
    console.log('Disconnected from radio.sheconomy.in');
  }

  /**
   * Fallback show data when radio.sheconomy.in is unavailable
   */
  getFallbackShow() {
    return {
      title: "SHEconomy Radio",
      host: "Live Programming",
      description: "Empowering women entrepreneurs through inspiring stories and business insights",
      isLive: true,
      startTime: new Date().toISOString(),
      image: "https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=200&h=200&fit=crop"
    };
  }

  /**
   * Fallback stream URL
   */
  getFallbackStreamUrl() {
    return "https://stream.sheconomy.in/live"; // Fallback stream
  }

  /**
   * Fallback schedule data
   */
  getFallbackSchedule() {
    return [
      {
        time: "09:00",
        title: "Morning Motivation",
        host: "Priya Sharma",
        description: "Start your day with entrepreneurial inspiration"
      },
      {
        time: "12:00",
        title: "Business Lunch",
        host: "Anita Patel",
        description: "Market insights and business strategies"
      },
      {
        time: "18:00",
        title: "Evening Excellence",
        host: "Riya Gupta",
        description: "Success stories from women leaders"
      }
    ];
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      baseUrl: this.baseUrl,
      metadata: this.metadata
    };
  }
}

// Create singleton instance
const radioService = new RadioService();

// Auto-connect on module load
radioService.connect().then(result => {
  console.log('Radio service initialization:', result);
});

export default radioService;
