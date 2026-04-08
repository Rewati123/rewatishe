"use client"

import { createContext, useContext, useEffect, useState } from "react"

export const MobileContext = createContext({ isMobile: false })

export const useMobile = () => useContext(MobileContext)

export default function MobileDetectWrapper({ children }) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener("resize", checkMobile)

    return () => {
      window.removeEventListener("resize", checkMobile)
    }
  }, [])

  return <MobileContext.Provider value={{ isMobile }}>{children}</MobileContext.Provider>
}
