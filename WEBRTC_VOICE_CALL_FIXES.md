# WebRTC Voice & Video Call Fixes

## Issues Fixed

### 1. **Incoming Call Modal Not Disappearing**

**Problem**: After answering a call, the incoming call modal would stay visible instead of transitioning to the active call modal.

**Solution**:

- Modified `answerCall()` in `call-store.js` to immediately update `callStatus` to "connecting" and clear `pendingOffer` before processing
- Removed the `onClose()` call from `handleAnswer()` in `IncomingCallModal.jsx` to let the state change handle UI updates naturally
- The modal now properly checks `callStatus === 'incoming'` and closes when the status changes

### 2. **Voice Call Audio Not Working**

**Problem**: In voice calls, users couldn't hear each other even though permissions were granted.

**Solution**:

- Enhanced audio constraints in `webrtc-manager.js` with proper WebRTC settings:
  ```javascript
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  }
  ```
- Added a hidden `<audio>` element in `ActiveCallModal.jsx` to explicitly play remote audio stream
- Improved remote stream handling to ensure audio tracks are properly added and logged
- Added audio ref (`remoteAudioRef`) that auto-plays remote stream for both voice and video calls

### 3. **Incoming Ringtone Not Stopping**

**Problem**: When a user received a call, the ringtone would continue playing even after answering or the call connecting.

**Solution**:

- Improved ringtone lifecycle management in `IncomingCallModal.jsx`:
  - Added separate `useEffect` to stop ringtone when modal closes (`!isOpen`)
  - Modified cleanup to ensure audio is paused and reset in all cases
  - Added immediate stop in `handleAnswer()` before processing the call
- Ringtone now properly stops when:
  - User answers the call
  - User rejects the call
  - Call is ended by the caller

### 4. **Call State When Recipient Is Busy**

**Problem**: When User A called User B, but User B was already chatting with User C, the call would show "connecting" indefinitely.

**Solution**:

- Added call state validation in `GlobalCallManager.jsx`:
  - Checks current call status before handling incoming calls
  - Only accepts incoming calls when `callStatus === 'idle'`
  - Logs ignored calls for debugging
- Added state check in `handleIncomingCall()` to prevent processing when already in a call
- This prevents conflicts and clearly shows when a user is busy

### 5. **Signal Processing Issues**

**Problem**: Duplicate signal processing and race conditions during answer handling.

**Solution**:

- Simplified signal handling in `handleCallSignal()`:
  - Removed complex duplicate detection that could cause valid signals to be ignored
  - Kept simple `isProcessingAnswer` flag for answer-specific protection
  - Improved logging for better debugging

## Additional Improvements

### Logging Enhancements

- Added comprehensive logging throughout the call flow:
  - Track initialization
  - Stream setup details
  - Call state transitions
  - Signal processing steps

### Code Quality

- Improved error handling with better try-catch blocks
- Added defensive checks for null/undefined values
- Enhanced state management to prevent race conditions

## Testing Checklist

- [ ] Voice call between two users (both can hear each other)
- [ ] Video call between two users (both can see and hear)
- [ ] Incoming call ringtone plays and stops properly
- [ ] Incoming call modal disappears after answering
- [ ] Outgoing call transitions to active call when answered
- [ ] Call rejection works properly
- [ ] Ending call cleans up all resources
- [ ] Busy state (user receives call while already in another conversation)
- [ ] Mute/unmute audio works
- [ ] Enable/disable video works (video calls only)
- [ ] Switch camera works (mobile video calls)

## Files Modified

1. `stores/call-store.js` - Core call state management
2. `lib/webrtc-manager.js` - WebRTC functionality and stream handling
3. `components/chat/IncomingCallModal.jsx` - Incoming call UI
4. `components/chat/ActiveCallModal.jsx` - Active call UI with audio
5. `components/calls/GlobalCallManager.jsx` - Global call signal handling

## Technical Notes

### Audio Playback

For voice calls to work properly, we need:

1. Proper audio constraints when getting user media
2. Remote stream to be set on an audio element with `autoPlay`
3. The audio element must call `.play()` explicitly (browsers may require user interaction)

### Call State Flow

```
Idle → Outgoing → Connecting → Connected → Idle
  ↓
Incoming → Connecting → Connected → Idle
```

### Signal Flow

```
Caller: startCall() → offer → answer received → ICE exchange → connected
Callee: incoming → offer received → answerCall() → answer sent → ICE exchange → connected
```
