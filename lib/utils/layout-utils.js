/**
 * Layout Utility Functions
 * Helper functions for converting components to full width layouts
 */

import { cn } from "@/lib/utils";

/**
 * Convert container classes to full width equivalents
 */
export const convertToFullWidth = (className) => {
  return className
    // Remove container constraints
    .replace(/container\s+mx-auto/g, 'w-full')
    .replace(/max-w-\w+\s+mx-auto/g, 'w-full')
    .replace(/max-w-\[[\d\w]+\]\s+mx-auto/g, 'w-full')
    // Remove standalone max-width classes
    .replace(/max-w-\w+/g, 'w-full')
    .replace(/max-w-\[[\d\w]+\]/g, 'w-full')
    // Clean up extra spaces
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Get responsive padding classes for full width layouts
 */
export const getFullWidthPadding = (size = 'default') => {
  const paddingMap = {
    none: '',
    sm: 'px-2 sm:px-3 lg:px-4',
    default: 'px-2 sm:px-4 lg:px-6 xl:px-8',
    lg: 'px-4 sm:px-6 lg:px-8 xl:px-12',
    xl: 'px-6 sm:px-8 lg:px-12 xl:px-16'
  };
  
  return paddingMap[size] || paddingMap.default;
};

/**
 * Get responsive grid classes for full width layouts
 */
export const getFullWidthGrid = (breakpoints = {}) => {
  const defaults = {
    xs: 1,
    sm: 2,
    md: 3,
    lg: 4,
    xl: 5,
    '2xl': 6
  };
  
  const config = { ...defaults, ...breakpoints };
  
  return cn(
    'grid w-full',
    `grid-cols-${config.xs}`,
    `sm:grid-cols-${config.sm}`,
    `md:grid-cols-${config.md}`,
    `lg:grid-cols-${config.lg}`,
    `xl:grid-cols-${config.xl}`,
    `2xl:grid-cols-${config['2xl']}`
  );
};

/**
 * Full width container wrapper
 */
export const FullWidthContainer = ({ 
  children, 
  className = '', 
  padding = 'default',
  background = 'transparent' 
}) => {
  const bgClass = background !== 'transparent' ? `bg-${background}` : '';
  
  return (
    <div className={cn('w-full min-w-0', bgClass, className)}>
      <div className={cn('w-full', getFullWidthPadding(padding))}>
        {children}
      </div>
    </div>
  );
};

/**
 * Responsive breakpoint utilities for full width
 */
export const breakpoints = {
  xs: '0px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
};

/**
 * Generate media queries for full width layouts
 */
export const generateMediaQueries = (styles) => {
  return Object.entries(styles).map(([breakpoint, style]) => {
    const minWidth = breakpoints[breakpoint];
    return minWidth === '0px' 
      ? style 
      : `@media (min-width: ${minWidth}) { ${style} }`;
  }).join(' ');
};

/**
 * Full width layout presets
 */
export const layoutPresets = {
  hero: {
    padding: 'lg',
    background: 'gradient-to-r from-blue-600 to-purple-600',
    textColor: 'text-white',
    spacing: 'py-16 lg:py-24'
  },
  
  content: {
    padding: 'default',
    background: 'white',
    spacing: 'py-8 lg:py-12'
  },
  
  gallery: {
    padding: 'sm',
    grid: {
      xs: 2,
      sm: 3,
      md: 4,
      lg: 5,
      xl: 6,
      '2xl': 7
    },
    gap: 'gap-2 lg:gap-4'
  },
  
  cards: {
    padding: 'default',
    grid: {
      xs: 1,
      sm: 2,
      md: 3,
      lg: 4,
      xl: 4,
      '2xl': 5
    },
    gap: 'gap-4 lg:gap-6'
  }
};

/**
 * Apply layout preset
 */
export const applyLayoutPreset = (preset, overrides = {}) => {
  const config = layoutPresets[preset];
  if (!config) return overrides;
  
  return { ...config, ...overrides };
};
