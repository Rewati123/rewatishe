/**
 * SHEconomy Brand Colors
 * Centralized color system for consistent branding across the platform
 */

export const BRAND_COLORS = {
  // Primary brand color
  primary: '#D5175F',
  
  // Brand color palette
  brand: {
    50: '#FDF2F8',
    100: '#FCE7F3',
    200: '#FBCFE8',
    300: '#F9A8D4',
    400: '#F472B6',
    500: '#D5175F', // Main brand color
    600: '#BE185D',
    700: '#9D174D',
    800: '#831843',
    900: '#701A75',
    950: '#4C1D95',
  },
  
  // Semantic colors using brand palette
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  
  // Neutral colors
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  }
};

// Tailwind class mappings for easy usage
export const BRAND_CLASSES = {
  // Background colors
  bg: {
    primary: 'bg-brand',
    light: 'bg-brand-50',
    medium: 'bg-brand-400',
    dark: 'bg-brand-700',
  },
  
  // Text colors
  text: {
    primary: 'text-brand',
    light: 'text-brand-300',
    medium: 'text-brand-600',
    dark: 'text-brand-800',
  },
  
  // Border colors
  border: {
    primary: 'border-brand',
    light: 'border-brand-200',
    medium: 'border-brand-400',
    dark: 'border-brand-600',
  },
  
  // Ring/focus colors
  ring: {
    primary: 'ring-brand',
    light: 'ring-brand-300',
    medium: 'ring-brand-500',
  },
  
  // Hover states
  hover: {
    bg: 'hover:bg-brand-600',
    text: 'hover:text-brand-700',
    border: 'hover:border-brand-500',
  }
};

// Component-specific color combinations
export const COMPONENT_COLORS = {
  button: {
    primary: 'bg-brand text-white hover:bg-brand-600 focus:ring-brand',
    secondary: 'bg-brand-100 text-brand-700 hover:bg-brand-200 focus:ring-brand',
    outline: 'border-brand text-brand hover:bg-brand-50 focus:ring-brand',
  },
  
  input: {
    default: 'border-gray-300 focus:border-brand focus:ring-brand',
    error: 'border-red-300 focus:border-red-500 focus:ring-red-500',
  },
  
  badge: {
    primary: 'bg-brand text-white',
    secondary: 'bg-brand-100 text-brand-700',
    outline: 'border-brand text-brand',
  },
  
  link: {
    primary: 'text-brand hover:text-brand-700',
    secondary: 'text-brand-600 hover:text-brand-800',
  }
};

export default BRAND_COLORS;