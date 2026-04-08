"use client";

import { useEffect } from 'react';
import { initializeGlobalErrorHandlers } from '@/lib/utils/global-error-handler';

export default function ErrorHandlerProvider({ children }) {
  useEffect(() => {
    initializeGlobalErrorHandlers();
  }, []);

  return children;
}