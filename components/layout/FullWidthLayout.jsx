"use client";

import { cn } from "@/lib/utils";

/**
 * FullWidthLayout Component
 * A reusable layout component that ensures full width utilization
 * while maintaining proper spacing and responsive behavior
 */
export default function FullWidthLayout({ 
  children, 
  className = "",
  containerClass = "",
  padded = true,
  centered = false,
  background = "transparent",
  ...props 
}) {
  const baseClasses = "w-full min-w-0";
  const paddingClasses = padded ? "px-2 sm:px-4 lg:px-6 xl:px-8" : "";
  const centerClasses = centered ? "mx-auto max-w-screen-2xl" : "";
  const backgroundClasses = background !== "transparent" ? `bg-${background}` : "";
  
  return (
    <div 
      className={cn(
        baseClasses,
        backgroundClasses,
        className
      )}
      {...props}
    >
      <div className={cn(
        "w-full",
        paddingClasses,
        centerClasses,
        containerClass
      )}>
        {children}
      </div>
    </div>
  );
}

/**
 * FullWidthSection Component
 * For content sections within full width layouts
 */
export function FullWidthSection({ 
  children, 
  className = "",
  spacing = "default",
  ...props 
}) {
  const spacingClasses = {
    none: "",
    tight: "py-2 lg:py-4",
    default: "py-4 lg:py-8",
    loose: "py-8 lg:py-16"
  };

  return (
    <section 
      className={cn(
        "w-full",
        spacingClasses[spacing],
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

/**
 * FullWidthGrid Component
 * Responsive grid that utilizes full width
 */
export function FullWidthGrid({ 
  children, 
  className = "",
  cols = "auto",
  gap = "default",
  ...props 
}) {
  const colClasses = {
    auto: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
    "1": "grid-cols-1",
    "2": "grid-cols-1 lg:grid-cols-2",
    "3": "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    "4": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
    "6": "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
  };

  const gapClasses = {
    none: "gap-0",
    tight: "gap-2 lg:gap-3",
    default: "gap-3 lg:gap-4",
    loose: "gap-4 lg:gap-6"
  };

  return (
    <div 
      className={cn(
        "grid w-full",
        colClasses[cols] || colClasses.auto,
        gapClasses[gap],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * FullWidthCard Component
 * Card component optimized for full width layouts
 */
export function FullWidthCard({ 
  children, 
  className = "",
  padding = "default",
  shadow = true,
  ...props 
}) {
  const paddingClasses = {
    none: "",
    tight: "p-3 lg:p-4",
    default: "p-4 lg:p-6",
    loose: "p-6 lg:p-8"
  };

  const shadowClasses = shadow ? "shadow-sm hover:shadow-md transition-shadow duration-200" : "";

  return (
    <div 
      className={cn(
        "w-full bg-white rounded-lg border border-gray-200",
        paddingClasses[padding],
        shadowClasses,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
