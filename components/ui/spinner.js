"use_client";
import React from "react";

export function Spinner({ size = "md", className = "" }) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  };
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-muted border-t-primary ${
        sizes[size] || sizes.md
      } ${className}`}
    ></span>
  );
}
