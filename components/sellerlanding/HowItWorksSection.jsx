
"use client"; 

import { ClipboardCheck, Package, ShoppingBag, ArrowRight, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: ClipboardCheck,
    number: "01",
    title: "Sign Up as a Seller",
    description: "Create your seller account with a simple application. Our team will guide you through the process.",
    color: "from-primary to-primary/80",
  },
  {
    icon: Package,
    number: "02",
    title: "Set Up Your Store",
    description: "Set up your store and add products. Customize your listings and manage everything independently.",
    color: "from-accent to-accent/80",
  },
  {
    icon: ShoppingBag,
    number: "03",
    title: "Connect & Sell",
    description: "Connect with buyers and the Sheconomy community. Start selling without paying any commission.",
    color: "from-success to-success/80",
  },
];

const HowItWorksSection = () => {
  const scrollToForm = () => {
    document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="py-16 sm:py-20 md:py-24 relative overflow-hidden bg-gradient-to-b from-background via-secondary/20 to-background">
      <div className="section-container relative z-10">
        <div className="text-center mb-10 sm:mb-12 md:mb-16 animate-fade-in">
          <div className="badge-premium mb-4 sm:mb-6 inline-flex text-xs sm:text-sm">
            <span>Simple 3-Step Process</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2">
            From sign-up to selling in just a few simple steps
          </p>
        </div>
        
        <div className="relative max-w-5xl mx-auto">
          {/* Connection line - desktop only */}
          <div className="hidden lg:block absolute top-32 left-[15%] right-[15%] h-1 bg-gradient-to-r from-primary via-accent to-success rounded-full" />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-4 lg:gap-6">
            {steps.map((step, index) => (
              <div 
                key={step.title}
                className="relative animate-slide-up"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                {/* Arrow for mobile */}
                {index < steps.length - 1 && (
                  <div className="md:hidden absolute -bottom-3 left-1/2 -translate-x-1/2 z-10">
                    <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8 text-primary rotate-90" />
                  </div>
                )}
                
                <div className="card-elevated p-5 sm:p-6 md:p-8 text-center h-full">
                  {/* Step number badge */}
                  <div className="relative inline-flex items-center justify-center mb-5 sm:mb-6 md:mb-8">
                    <div className={`w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-gradient-to-br ${step.color} rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-lg`}>
                      <step.icon className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-primary-foreground" />
                    </div>
                    <span className="absolute -top-2 -right-2 sm:-top-3 sm:-right-3 w-8 h-8 sm:w-10 sm:h-10 bg-card border-2 border-border text-foreground rounded-full flex items-center justify-center text-sm sm:text-lg font-bold shadow-md">
                      {step.number}
                    </span>
                  </div>
                  
                  <h3 className="font-display text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3 md:mb-4">{step.title}</h3>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
          
          {/* CTA */}
          <div className="text-center mt-8 sm:mt-10 md:mt-12 animate-slide-up delay-500">
            <Button 
              variant="hero" 
              size="xl" 
              onClick={scrollToForm}
              className="rounded-xl sm:rounded-2xl px-6 sm:px-10 h-12 sm:h-14 text-sm sm:text-base animate-pulse-glow touch-target"
            >
              Get Started Now
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
