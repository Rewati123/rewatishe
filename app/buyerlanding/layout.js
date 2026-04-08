import React from 'react'
import Header from "@/components/buyer-landing/Header";

const buyerlayout = ({children}) => {
  return (
    <div>
      <Header />
      {children}
  
    </div>
  )
}

export default buyerlayout