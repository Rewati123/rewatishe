# WhatsApp-Style Voice & Video Calling Implementation

## Overview

This implementation adds complete WhatsApp-style voice and video calling functionality to your SheEconomy chat system using WebRTC, Zustand state management, and Supabase for signaling.

## Features Implemented

### ✅ Core Calling Features

- **Voice calls** with crystal-clear audio
- **Video calls** with camera controls
- **Call duration tracking** and automatic message generation
- **Real-time call signaling** through Supabase
- **Call status management** (incoming, outgoing, connecting, connected)
- **WebRTC peer-to-peer connection** for optimal performance

### ✅ User Interface

- **WhatsApp-style call UI** with proper modals
- **Incoming call modal** with ringtone and answer/reject options
- **Outgoing call modal** with calling tone and animated rings
- **Active call interface** with video streams and controls
- **Call control buttons** (mute, camera toggle, end call, switch camera)
- **Call messages in chat** showing duration and call type

### ✅ Advanced Features

- **Camera switching** (front/back on mobile)
- **Mute/unmute** audio during calls
- **Video enable/disable** during video calls
- **Call history messages** automatically sent to chat
- **Missed call notifications**
- **Call duration formatting** (MM:SS or HH:MM:SS)

## Files Created/Modified

### New Files Created:

```
lib/
  webrtc-manager.js           # Core WebRTC management class
stores/
  call-store.js              # Zustand store for call state management
components/chat/
  IncomingCallModal.jsx      # Incoming call UI
  OutgoingCallModal.jsx      # Outgoing call UI
  ActiveCallModal.jsx        # Active call interface
  CallMessageBubble.jsx      # Call message display
public/sounds/
  README.md                  # Audio files guide
```

### Modified Files:

```
components/chat/
  ChatHeader.jsx             # Added call buttons with handlers
  MobileWhatsAppChat.jsx     # Integrated call system
  MessageBubble.jsx          # Added call message support
```

## How to Test the Implementation

### 1. Install Dependencies

All required dependencies are already in your package.json:

```bash
npm install
```

### 2. Add Audio Files

Add these audio files to `public/sounds/`:

- `incoming-call.mp3` - Ringtone for incoming calls
- `outgoing-call.mp3` - Tone for outgoing calls

### 3. Setup Environment

Ensure your `.env.local` has:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Database Updates

Add call message support to your messages table:

```sql
-- Add message_type column if not exists
ALTER TABLE messages ADD COLUMN IF NOT EXISTS message_type VARCHAR(50) DEFAULT 'text';

-- Add metadata column for call information
ALTER TABLE messages ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Index for better performance
CREATE INDEX IF NOT EXISTS idx_messages_type ON messages(message_type);
```

### 5. Test the Features

#### Starting Calls

1. Open a conversation
2. Click the **Phone icon** for voice call
3. Click the **Video icon** for video call
4. The outgoing call modal will appear with calling tone

#### Receiving Calls

1. When someone calls you, the incoming call modal appears
2. You'll hear the ringtone (if audio files are added)
3. Click green phone to **answer** or red phone to **reject**

#### During Calls

- **Mute/Unmute**: Click microphone icon
- **Camera On/Off**: Click video icon (video calls only)
- **Switch Camera**: Click rotate icon (mobile video calls)
- **End Call**: Click red phone icon

#### Call Messages

- After ending calls, automatic messages are sent showing:
  - Call type (voice/video)
  - Call duration (if answered)
  - "Missed call" status (if not answered)

## Technical Architecture

### WebRTC Flow

1. **Caller** clicks call button → `startCall()` in call store
2. **WebRTC offer** created and sent via Supabase realtime
3. **Callee** receives signal → incoming call modal shown
4. **Answer** creates WebRTC answer → peer connection established
5. **Media streams** exchanged for audio/video
6. **Call ends** → cleanup and duration message sent

### State Management

- **useCallStore**: Central call state with Zustand
- **WebRTCManager**: Handles peer connections and media
- **Supabase Realtime**: Signaling between peers

### Security & Performance

- **STUN servers** for NAT traversal (Google's public STUN)
- **Peer-to-peer** connections (no media through servers)
- **Automatic cleanup** when calls end or components unmount
- **Error handling** for media permissions and connection failures

## Production Considerations

### TURN Servers

For production, add TURN servers to `webrtc-manager.js`:

```javascript
iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  {
    urls: "turn:your-turn-server.com:3478",
    username: "your-username",
    credential: "your-password",
  },
];
```

### Media Quality

Current settings in `WebRTCManager`:

- **Video**: 640x480 @ 30fps (adjustable)
- **Audio**: Default quality (48kHz)
- **Bandwidth**: Automatic adaptation

### Browser Compatibility

- **Chrome/Edge**: Full support
- **Firefox**: Full support
- **Safari**: iOS 11+ required for WebRTC
- **Mobile browsers**: Camera switching supported

## Troubleshooting

### No Audio/Video

- Check browser permissions for camera/microphone
- Ensure HTTPS in production (WebRTC requirement)
- Verify Supabase realtime is working

### Connection Issues

- Check STUN/TURN server configuration
- Verify network firewalls allow WebRTC traffic
- Check browser console for WebRTC errors

### Call Not Connecting

- Verify Supabase channels are working
- Check conversation IDs match between users
- Ensure both users have valid user IDs

## Usage Example

```javascript
// Starting a video call
const handleVideoCall = async () => {
  await startCall(conversationId, participantId, "video");
};

// Starting a voice call
const handleVoiceCall = async () => {
  await startCall(conversationId, participantId, "voice");
};

// Call state in components
const { callStatus, currentCall, endCall } = useCallStore();
```

The implementation is now complete and ready for testing! 🎉
