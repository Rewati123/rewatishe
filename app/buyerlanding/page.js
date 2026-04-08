import React from 'react'
import Hero from "@/components/buyer-landing/Hero";
import SocialProof from "@/components/buyer-landing/SocialProof";
import WhyShop from "@/components/buyer-landing/WhyShop";
import Categories from "@/components/buyer-landing/Categories";
import Difference from "@/components/buyer-landing/Difference";
import SignupForm from "@/components/buyer-landing/SignupForm";
const buyerpage = () => {
  return (
    <div>

   <Hero />
        <SocialProof />
        <WhyShop />
        <Categories />
        <Difference />
        <SignupForm />


    </div>
  )
}

export default buyerpage