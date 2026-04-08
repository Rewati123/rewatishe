// app/sellerpage/page.jsx
"use client";

import React from "react";
import HeroSection from "@/components/sellerlanding/HeroSection";
import IntroductionSection from "@/components/sellerlanding/IntroductionSection";
import BenefitsSection from "@/components/sellerlanding/BenefitsSection";
import EligibilitySection from "@/components/sellerlanding/EligibilitySection";
import HowItWorksSection from "@/components/sellerlanding/HowItWorksSection";
import TestimonialsSection from "@/components/sellerlanding/TestimonialsSection";
import TrustSection from "@/components/sellerlanding/TrustSection";
import ApplicationForm from "@/components/sellerlanding/ApplicationForm";
import FAQSection from "@/components/sellerlanding/FAQSection";
import CallToAction from "@/components/sellerlanding/CallToAction";
import ReadyToSell from "@/components/sellerlanding/ReadyToSell";

const Sellerpage = () => {
  return (
    <div>
      {/* Page Content */}
      <HeroSection />
      <IntroductionSection />
      <BenefitsSection />
      <ReadyToSell />
      <EligibilitySection />
      <HowItWorksSection />
      <TestimonialsSection />
      <TrustSection />
      <CallToAction />
      <FAQSection />

      {/* Application Form */}
      <ApplicationForm isPopup={false} />
    </div>
  );
};

export default Sellerpage;
