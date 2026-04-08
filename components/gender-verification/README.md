# Enhanced Liveness Detection UI Guide

This documentation covers the modular visual guide system for liveness detection that provides clear, animated feedback during blink challenges.

## Overview

The enhanced liveness detection system includes multiple modular components that guide users through the blink challenge with visual cues, animations, and clear status messages.

## Components

### 1. BlinkChallengeGuide (Basic)

A simple, text-based guide component that provides clear status messages and progress indicators.

**Features:**
- Color-coded status messages
- Progress indicators for multi-blink challenges
- Responsive positioning
- Smooth transitions

**Usage:**
```jsx
<BlinkChallengeGuide
  isActive={isActive}
  faceDetected={faceDetected}
  detectionActive={detectionActive}
  currentChallenge={currentChallenge}
  gestureData={gestureData}
  position="bottom" // or "top"
/>
```

### 2. AdvancedBlinkGuide (Enhanced)

An advanced guide with eye animations, enhanced visual feedback, and smooth transitions.

**Features:**
- Animated eye icons that show blinking states
- Enhanced visual feedback with animations
- Progress bars and status dots
- Backdrop blur effects
- Success animations

**Usage:**
```jsx
<AdvancedBlinkGuide
  isActive={isActive}
  faceDetected={faceDetected}
  detectionActive={detectionActive}
  currentChallenge={currentChallenge}
  gestureData={gestureData}
  position="bottom" // or "top"
/>
```

### 3. useLivenessGuide Hook

A React hook that provides easy switching between different guide types.

**Usage:**
```jsx
const { GuideComponent, currentGuideType, switchGuide } = useLivenessGuide('basic')

// Switch between guide types
switchGuide('advanced')

// Use the component
<GuideComponent {...props} />
```

### 4. LivenessGuideSettings

A settings component for configuring and switching between different guide types.

**Usage:**
```jsx
<LivenessGuideSettings
  currentGuideType={guideType}
  onGuideTypeChange={setGuideType}
  showPreview={true}
/>
```

## State Management

The guide system responds to the following states:

### Challenge States

1. **Hidden** - Challenge is not active
2. **Warning** - Face not detected
3. **Preparing** - "Get ready to blink..."
4. **Ready** - "Blink now!" (actively monitoring)
5. **Detecting** - "Hold..." (blink in progress)
6. **Success** - "✅ Blink detected!" (brief success message)
7. **Completed** - "Challenge completed!"

### Visual Feedback

- **Color coding**: Different background colors for each state
- **Animations**: Pulse, bounce, and fade effects
- **Icons**: Animated eye icons (advanced guide only)
- **Progress**: Progress bars and completion dots

## Integration

### With LivenessDetection Component

```jsx
import LivenessDetection from './components/gender-verification/LivenessDetection'

<LivenessDetection
  isActive={isActive}
  currentChallenge={challenge}
  guideType="advanced" // 'basic' or 'advanced'
  onFaceDetected={handleFaceDetected}
  onChallengeComplete={handleChallengeComplete}
  onChallengeFail={handleChallengeFail}
  onProgressUpdate={handleProgressUpdate}
/>
```

### Props Interface

```typescript
interface LivenessDetectionProps {
  isActive: boolean
  currentChallenge: {
    id: string           // 'blink'
    requiredCount: number // Number of blinks required
    timeout?: number     // Optional timeout in ms
  }
  guideType?: 'basic' | 'advanced' // Guide component type
  onFaceDetected: (detected: boolean) => void
  onChallengeComplete: () => void
  onChallengeFail: (reason: string) => void
  onProgressUpdate: (progress: number) => void
}
```

## Customization

### Creating Custom Guides

You can create custom guide components by following this interface:

```jsx
const CustomGuide = ({
  isActive,
  faceDetected,
  detectionActive,
  currentChallenge,
  gestureData,
  position
}) => {
  // Your custom implementation
  return <div>Custom Guide Content</div>
}
```

### Styling

The components use Tailwind CSS classes and can be customized by:

1. Modifying the color schemes in the component files
2. Adjusting animation durations and effects
3. Changing positioning and sizing
4. Adding custom CSS classes

### Adding New Guide Types

1. Create a new guide component
2. Add it to the `useLivenessGuide` hook
3. Update the `LivenessGuideSettings` component
4. Add it to the available types

## Best Practices

1. **State Timing**: Ensure message timing matches the detection state machine
2. **Accessibility**: Use clear, readable text and appropriate color contrast
3. **Performance**: Avoid heavy animations during active detection
4. **User Experience**: Provide clear feedback for all states
5. **Testing**: Test with different lighting conditions and face positions

## Examples

See `LivenessDetectionExample.js` for a complete implementation example showing:
- Challenge management
- Progress tracking
- Guide type switching
- Settings integration

## Troubleshooting

### Common Issues

1. **Messages not showing**: Check if `isActive` and `currentChallenge` are properly set
2. **Timing issues**: Verify state transitions in the parent component
3. **Styling problems**: Ensure Tailwind CSS is properly configured
4. **Animation performance**: Reduce animation complexity for lower-end devices

### Debug Information

The LivenessDetection component includes debug information in the bottom-left corner showing:
- Face detection status
- Detection active status
- MediaPipe loading status
- Current challenge ID
- Any MediaPipe errors
