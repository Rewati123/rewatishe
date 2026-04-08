
"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Shield, Zap } from "lucide-react";
// import heroImage from "@/assets/hero-image.jpg";

const Hero = () => {
  const scrollToSignup = () => {
    document.getElementById("signup")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen overflow-hidden">
      {/* Hero Background Image */}
      <div className="absolute inset-0">
             <img
          src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-logo/Hero-slider/hero-image.jpg"
          alt="Women entrepreneurs showcasing products"
          className="w-full h-full object-cover object-center"
        />

        {/* Mobile: full overlay, Desktop: gradient from left */}
        <div className="absolute inset-0 bg-foreground/85 md:bg-gradient-to-r md:from-foreground/90 md:via-foreground/70 md:to-transparent" />
      </div>
      
      <div className="container relative z-10 pt-20 md:pt-24 px-4 sm:px-6">
        <div className="min-h-[calc(100vh-5rem)] md:min-h-[calc(100vh-6rem)] flex items-center">
          <div className="w-full max-w-2xl mx-auto md:mx-0">
            {/* Urgency Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-accent text-accent-foreground font-semibold text-xs sm:text-sm mb-4 sm:mb-6 shadow-lg"
            >
              <Zap className="w-3 h-3 sm:w-4 sm:h-4" />
              🎉 Join 10,000+ Happy Shoppers!
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-background leading-tight mb-4 sm:mb-6"
            >
              Shop From{" "}
              <span className="text-secondary">Women-Owned</span>{" "}
              Brands.{" "}
              <span className="text-accent">Support Real</span>{" "}
              Businesses.
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-sm sm:text-base md:text-lg lg:text-xl text-background/80 mb-5 sm:mb-8 leading-relaxed"
            >
              Discover unique products from verified women entrepreneurs. 
              <strong className="text-background"> Zero commission</strong> means better prices for you 
              and fair earnings for sellers.
            </motion.p>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap gap-3 sm:gap-4 mb-5 sm:mb-8"
            >
              <div className="flex items-center gap-1.5 sm:gap-2 text-background/90 text-xs sm:text-sm">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                <span>Verified Sellers</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-background/90 text-xs sm:text-sm">
                <Star className="w-4 h-4 sm:w-5 sm:h-5 text-accent fill-accent" />
                <span>4.9/5 Rating</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-background/90 text-xs sm:text-sm">
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                <span>Fast Shipping</span>
              </div>
            </motion.div>
            
            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-3 sm:gap-4"
            >
              <Button variant="hero" size="lg" onClick={scrollToSignup} className="group w-full sm:w-auto text-sm sm:text-base">
                Join Sheconomy — It's Free
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                onClick={() => document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" })}
                className="border-background/30 text-background hover:bg-background/10 hover:text-background w-full sm:w-auto text-sm sm:text-base"
              >
                Explore Products
              </Button>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-2 sm:flex sm:flex-wrap gap-4 sm:gap-6 lg:gap-8 mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-background/20"
            >
              <div className="text-center sm:text-left">
                <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-background">500+</div>
                <div className="text-xs sm:text-sm text-background/70">Women Sellers</div>
              </div>
              <div className="text-center sm:text-left">
                <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-background">10K+</div>
                <div className="text-xs sm:text-sm text-background/70">Products</div>
              </div>
              <div className="text-center sm:text-left">
                <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-accent">0%</div>
                <div className="text-xs sm:text-sm text-background/70">Commission</div>
              </div>
              <div className="text-center sm:text-left">
                <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-background">50K+</div>
                <div className="text-xs sm:text-sm text-background/70">Happy Customers</div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
