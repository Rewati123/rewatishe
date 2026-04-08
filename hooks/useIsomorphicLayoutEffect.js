'use client'

import { useEffect, useLayoutEffect } from 'react'

/**
 * useIsomorphicLayoutEffect
 * 
 * Uses useLayoutEffect on the client and useEffect on the server
 * This prevents warnings about useLayoutEffect during SSR
 */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export default useIsomorphicLayoutEffect
