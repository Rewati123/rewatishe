'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lightbulb, Camera, Shield, User, CheckCircle, AlertTriangle, RefreshCw, MessageSquare } from 'lucide-react';

/**
 * AI-powered user guide for gender verification process
 * Provides intelligent guidance based on user progress and errors
 */
const AIUserGuide = ({
  currentStep = 'initial',
  error = null,
  isProcessing = false,
  verificationResult = null,
  onRetry = null,
  onNext = null
}) => {
  const router = useRouter();
  const [guideMessage, setGuideMessage] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isVisible, setIsVisible] = useState(true);

  // AI-powered guidance based on current state
  useEffect(() => {
    generateAIGuidance();
  }, [currentStep, error, isProcessing, verificationResult]);

  const generateAIGuidance = () => {
    let message = '';
    let stepSuggestions = [];

    switch (currentStep) {
      case 'initial':
        message = "👋 Welcome! Let's verify your identity to ensure platform safety for all women.";
        stepSuggestions = [
          { icon: Shield, text: "This process is secure and your data is protected", priority: 'high' },
          { icon: Camera, text: "You'll need to take a clear photo of your face", priority: 'medium' },
          { icon: User, text: "Verification helps maintain our women-only community", priority: 'low' }
        ];
        break;

      case 'camera-setup':
        message = "📷 Let's set up your camera for the best verification results.";
        stepSuggestions = [
          { icon: Lightbulb, text: "Find good lighting - natural light works best", priority: 'high' },
          { icon: Camera, text: "Position yourself in the center of the camera view", priority: 'high' },
          { icon: Shield, text: "Make sure your face is clearly visible", priority: 'medium' }
        ];
        break;

      case 'photo-capture':
        message = "📱 Ready to take your verification photo!";
        stepSuggestions = [
          { icon: Camera, text: "Look directly at the camera", priority: 'high' },
          { icon: User, text: "Keep your face centered in the frame", priority: 'high' },
          { icon: Shield, text: "Stay still for 2-3 seconds after capture", priority: 'medium' }
        ];
        break;

      case 'processing':
        message = "🔍 AI is analyzing your photo... This usually takes 10-30 seconds.";
        stepSuggestions = [
          { icon: RefreshCw, text: "Please wait while we verify your image", priority: 'high' },
          { icon: Shield, text: "Your data is encrypted and secure", priority: 'low' },
          { icon: CheckCircle, text: "Almost done! Just a few more seconds", priority: 'medium' }
        ];
        break;

      case 'error':
        message = generateErrorGuidance(error);
        stepSuggestions = generateErrorSuggestions(error);
        break;

      case 'success':
        message = "🎉 Verification successful! Your profile has been updated.";
        stepSuggestions = [
          { icon: CheckCircle, text: "Gender verification completed successfully", priority: 'high' },
          { icon: Shield, text: "Your verification is now active", priority: 'medium' },
          { icon: User, text: "You can now access all platform features", priority: 'low' }
        ];
        break;

      default:
        message = "🤖 I'm here to help you with any questions about verification.";
        stepSuggestions = [
          { icon: MessageSquare, text: "Feel free to retry if you encounter issues", priority: 'medium' }
        ];
    }

    setGuideMessage(message);
    setSuggestions(stepSuggestions);
  };

  const generateErrorGuidance = (error) => {
    if (!error) return "🤖 I'm here to help you resolve any issues.";

    const errorMessage = error.message || error.toString();

    // AI-powered error analysis
    if (errorMessage.includes('User profile not found')) {
      return "🔐 Authentication issue detected. Let me help you get logged in properly.";
    } else if (errorMessage.includes('rate limit') || errorMessage.includes('quota')) {
      return "⏰ API rate limit reached. Don't worry, this is temporary!";
    } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      return "🌐 Network connection issue detected. Let's try to reconnect.";
    } else if (errorMessage.includes('camera') || errorMessage.includes('permission')) {
      return "📷 Camera access issue. Let me guide you through fixing this.";
    } else if (errorMessage.includes('face') || errorMessage.includes('detection')) {
      return "👤 Face detection issue. Let's optimize your photo for better results.";
    } else if (errorMessage.includes('image') || errorMessage.includes('format')) {
      return "🖼️ Image format issue. Let's make sure your photo meets requirements.";
    } else if (errorMessage.includes('FACE++') || errorMessage.includes('API')) {
      return "🔧 Service temporarily unavailable. Let's try alternative approaches.";
    } else {
      return "🤖 I detected an issue. Let me provide some smart solutions to help you.";
    }
  };

  const generateErrorSuggestions = (error) => {
    if (!error) return [];

    const errorMessage = error.message || error.toString();
    let suggestions = [];

    if (errorMessage.includes('User profile not found')) {
      suggestions = [
        { icon: User, text: "Please log out and log back in", priority: 'high', action: 'logout' },
        { icon: RefreshCw, text: "Refresh the page and try again", priority: 'high', action: 'refresh' },
        { icon: Shield, text: "Clear browser cache and cookies", priority: 'medium', action: 'clear-cache' }
      ];
    } else if (errorMessage.includes('rate limit') || errorMessage.includes('quota')) {
      suggestions = [
        { icon: RefreshCw, text: "Wait 60 seconds and try again", priority: 'high', action: 'wait' },
        { icon: Camera, text: "Try again in a few minutes", priority: 'medium', action: 'retry-later' },
        { icon: MessageSquare, text: "Contact support if issue persists", priority: 'low', action: 'contact-support' }
      ];
    } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      suggestions = [
        { icon: RefreshCw, text: "Check your internet connection", priority: 'high', action: 'check-network' },
        { icon: RefreshCw, text: "Try again in a moment", priority: 'high', action: 'retry' },
        { icon: Shield, text: "Switch to a different network if available", priority: 'medium', action: 'switch-network' }
      ];
    } else if (errorMessage.includes('camera') || errorMessage.includes('permission')) {
      suggestions = [
        { icon: Camera, text: "Allow camera access in browser settings", priority: 'high', action: 'enable-camera' },
        { icon: RefreshCw, text: "Refresh page and grant permissions", priority: 'high', action: 'refresh-permissions' },
        { icon: Shield, text: "Check if camera is being used by other apps", priority: 'medium', action: 'check-camera-usage' }
      ];
    } else if (errorMessage.includes('face') || errorMessage.includes('detection')) {
      suggestions = [
        { icon: Lightbulb, text: "Improve lighting - use natural light if possible", priority: 'high', action: 'improve-lighting' },
        { icon: User, text: "Remove sunglasses, hats, or face coverings", priority: 'high', action: 'remove-accessories' },
        { icon: Camera, text: "Position face directly in front of camera", priority: 'medium', action: 'position-face' }
      ];
    } else {
      suggestions = [
        { icon: RefreshCw, text: "Try the verification process again", priority: 'high', action: 'retry' },
        { icon: Camera, text: "Take a new photo with better lighting", priority: 'medium', action: 'retake-photo' },
        { icon: MessageSquare, text: "Contact support if problem continues", priority: 'low', action: 'contact-support' }
      ];
    }

    return suggestions;
  };

  const handleSuggestionClick = (action) => {
    switch (action) {
      case 'retry':
        onRetry?.();
        break;
      case 'refresh':
        router.refresh();
        break;
      case 'logout':
        // Implement logout functionality
        break;
      case 'clear-cache':
        // Guide user to clear cache
        alert('Please clear your browser cache:\n\n1. Press Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)\n2. Select "All time" as time range\n3. Check "Cookies" and "Cached images"\n4. Click "Clear data"');
        break;
      case 'wait':
        setTimeout(() => onRetry?.(), 60000); // Wait 1 minute
        break;
      case 'contact-support':
        // Implement support contact
        break;
      default:
        onRetry?.();
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4 mb-4 shadow-sm transition-all duration-300 ease-in-out">
      {/* AI Guide Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center transition-transform duration-500 ${isProcessing ? 'animate-spin' : ''}`}>
          <MessageSquare className="w-4 h-4 text-white" />
        </div>
        <h3 className="text-lg font-semibold text-purple-800">AI Guide</h3>
        <button
          onClick={() => setIsVisible(false)}
          className="ml-auto text-gray-400 hover:text-gray-600 text-xl"
        >
          ×
        </button>
      </div>

      {/* AI Message */}
      <div className="mb-4">
        <p className="text-gray-700 leading-relaxed">{guideMessage}</p>
      </div>

      {/* Smart Suggestions */}
      {suggestions.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-600 mb-2">💡 Smart Suggestions:</h4>
          {suggestions.map((suggestion, index) => {
            const Icon = suggestion.icon;
            return (
              <div
                key={index}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all hover:shadow-sm transform hover:scale-105 ${getPriorityColor(suggestion.priority)}`}
                onClick={() => suggestion.action && handleSuggestionClick(suggestion.action)}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm flex-1">{suggestion.text}</span>
                {suggestion.priority === 'high' && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                    Important
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 mt-4 pt-3 border-t border-purple-200">
        {onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all hover:scale-105 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        )}
        {onNext && (
          <button
            onClick={onNext}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all hover:scale-105 text-sm"
          >
            <CheckCircle className="w-4 h-4" />
            Continue
          </button>
        )}
        <button
          onClick={() => setIsVisible(!isVisible)}
          className="ml-auto px-3 py-2 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors text-sm"
        >
          {isVisible ? 'Hide Guide' : 'Show Guide'}
        </button>
      </div>
    </div>
  );
};

export default AIUserGuide;
