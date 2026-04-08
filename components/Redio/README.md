# Radio.sheconomy.in Integration

This directory contains components for integrating with **radio.sheconomy.in**, providing live radio streaming, schedule information, and radio navigation functionality.

## 🎵 Components Overview

### Core Components

- **`RadioNavigation.js`** - Main navigation component that connects to radio.sheconomy.in
- **`PlayerSection.js`** - Audio player with live streaming from radio.sheconomy.in
- **`HeroSection.js`** - Hero section showing connection status and current show info

### Services & Hooks

- **`/lib/services/radio-service.js`** - Core service for connecting to radio.sheconomy.in API
- **`/hooks/useRadio.js`** - React hook for easy access to radio functionality

### Pages

- **`/app/radio/page.js`** - Main radio page with navigation and player
- **`/app/radio/schedule/page.js`** - Schedule page showing programming from radio.sheconomy.in

## 🚀 Features

### ✅ Live Radio Streaming
- Connects to radio.sheconomy.in stream
- Real-time audio playback
- Connection status monitoring
- Fallback for offline mode

### ✅ Show Information
- Current show title and host
- Live listener count
- Real-time show updates
- Schedule browsing

### ✅ Navigation
- Quick access to radio features
- External links to radio.sheconomy.in
- Connection status indicators
- Offline mode support

### ✅ API Integration
- `/api/status` - Check radio service status
- `/api/current-show` - Get current playing show
- `/api/stream-url` - Get live stream URL
- `/api/schedule` - Get programming schedule
- `/api/listeners` - Get listener count
- `/api/request-song` - Submit song requests

## 🔧 Technical Implementation

### Radio Service
The `radioService` handles all communication with radio.sheconomy.in:

```javascript
import radioService from '@/lib/services/radio-service';

// Connect to radio.sheconomy.in
await radioService.connect();

// Get current show
const show = await radioService.getCurrentShow();

// Get stream URL
const streamUrl = await radioService.getStreamUrl();
```

### useRadio Hook
Provides reactive state management for radio functionality:

```javascript
import useRadio from '@/hooks/useRadio';

const { 
  isConnected, 
  currentShow, 
  listenerCount,
  connect,
  getStreamUrl 
} = useRadio();
```

### Navigation Integration
The `RadioNavigation` component provides a central hub for all radio features:

```javascript
import RadioNavigation from '@/components/Redio/RadioNavigation';

// Displays connection status, quick actions, and navigation grid
<RadioNavigation />
```

## 🌐 radio.sheconomy.in Integration Points

### Connection Status
- **Connected**: Full functionality with live data
- **Offline**: Fallback mode with cached/default data

### API Endpoints
- `https://radio.sheconomy.in/api/status`
- `https://radio.sheconomy.in/api/current-show`
- `https://radio.sheconomy.in/api/stream-url`
- `https://radio.sheconomy.in/api/schedule`
- `https://radio.sheconomy.in/api/listeners`

### External Links
- Schedule: `https://radio.sheconomy.in/schedule`
- Song Requests: `https://radio.sheconomy.in/request`
- Contact: `https://radio.sheconomy.in/contact`

## 🎯 Usage Examples

### Basic Player
```jsx
import { PlayerSection } from '@/components/Redio/PlayerSection';

<PlayerSection />
```

### Navigation Menu
```jsx
import RadioNavigation from '@/components/Redio/RadioNavigation';

<RadioNavigation />
```

### Connection Status
```jsx
import useRadio from '@/hooks/useRadio';

const { isConnected, currentShow } = useRadio();

return (
  <div>
    Status: {isConnected ? 'Connected' : 'Offline'}
    {currentShow && <p>Now: {currentShow.title}</p>}
  </div>
);
```

## 🔄 State Management

The radio integration uses event-driven state management:

- **Connected/Disconnected** events
- **Show changed** events
- **Real-time listener updates**
- **Automatic reconnection**

## 🛠 Error Handling

- Graceful fallback when radio.sheconomy.in is unavailable
- Default content for offline mode
- User-friendly error messages
- Automatic retry mechanisms

## 📱 Mobile Support

- Responsive design for all devices
- Touch-friendly controls
- Mobile audio playback optimization
- Progressive enhancement

---

**Note**: This integration provides a seamless connection to radio.sheconomy.in while maintaining full functionality even when the external service is unavailable through intelligent fallback mechanisms.
