"use client";

import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Only log meaningful errors in development
    const isJSONError = error.message?.includes('Unexpected end of JSON input') ||
                       error.message?.includes('JSON.parse');
    const isAPIError = error.message?.includes('No API key found');
    const isHMRError = error.message?.includes('hot-reloader') ||
                      error.message?.includes('webpack-hmr');

    if (process.env.NODE_ENV === 'development' &&
        !isAPIError && !isJSONError && !isHMRError) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    // Handle JSON parsing errors silently
    if (isJSONError && process.env.NODE_ENV === 'development') {
      console.warn('JSON parsing error caught by ErrorBoundary (handled silently)');
    }
  }

  render() {
    if (this.state.hasError) {
      // Return null to hide the component instead of showing error UI
      return this.props.fallback || null;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
