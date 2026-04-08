
"use client";

import { Button } from "@/components/ui/button";
import { MessageCircle, ArrowRight, Star, TrendingUp, Award, Sparkles, ShoppingBag, Users, Package, Heart, Bell, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

const AnimatedPlatformShowcase = ({ isMobile = false }) => {

  const [activeNotification, setActiveNotification] = useState(0);
  const [orderCount, setOrderCount] = useState(127);
  const [earnings, setEarnings] = useState(45230);

  const notifications = [
    { icon: ShoppingBag, text: "New order received!", color: "text-success", bg: "bg-success/20" },
    { icon: Users, text: "New community member joined", color: "text-primary", bg: "bg-primary/20" },
    { icon: Heart, text: "Your product was liked", color: "text-accent", bg: "bg-accent/20" },
    { icon: Bell, text: "Live workshop starting soon", color: "text-blue-500", bg: "bg-blue-500/20" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveNotification((prev) => (prev + 1) % notifications.length);
      setOrderCount((prev) => prev + Math.floor(Math.random() * 3));
      setEarnings((prev) => prev + Math.floor(Math.random() * 500));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Mobile version - compact horizontal card
  if (isMobile) {
    return (
      <div className="relative w-full animate-slide-up delay-300">
        <div className="bg-gradient-to-br from-card via-card to-secondary/50 rounded-2xl shadow-xl border border-border/50 overflow-hidden">
          {/* Compact Header */}
          <div className="bg-gradient-to-r from-primary to-accent px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-white/20 rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-xs">S</span>
              </div>
              <span className="text-white font-medium text-sm">Seller Dashboard</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
              <span className="text-white/80 text-xs">Live</span>
            </div>
          </div>

          {/* Mobile Stats Row */}
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-xl p-3">
                <p className="text-[10px] text-muted-foreground mb-0.5">Today's Orders</p>
                <p className="text-xl font-bold text-foreground">{orderCount}</p>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5 text-success" />
                  <span className="text-[10px] text-success">+23%</span>
                </div>
              </div>
              <div className="bg-secondary/50 rounded-xl p-3">
                <p className="text-[10px] text-muted-foreground mb-0.5">Earnings</p>
                <p className="text-xl font-bold gradient-text">₹{earnings.toLocaleString()}</p>
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5 text-success" />
                  <span className="text-[10px] text-success">0% fee</span>
                </div>
              </div>
            </div>

            {/* Mobile Notification */}
            <div className="relative h-12 overflow-hidden rounded-lg">
              {notifications.map((notification, index) => {
                const Icon = notification.icon;
                return (
                  <div
                    key={index}
                    className={`absolute inset-0 flex items-center gap-2 px-3 ${notification.bg} rounded-lg transition-all duration-500 ${
                      index === activeNotification
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-full"
                    }`}
                  >
                    <div className={`w-8 h-8 ${notification.bg} rounded-full flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${notification.color}`} />
                    </div>
                    <div>
                      <p className="font-medium text-xs">{notification.text}</p>
                      <p className="text-[10px] text-muted-foreground">Just now</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Community Preview */}
            <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <p className="font-medium text-xs">Community Active</p>
                </div>
                <div className="flex -space-x-1.5">
                  {["👩🏽", "👩🏻", "👩🏾"].map((emoji, i) => (
                    <div key={i} className="w-5 h-5 bg-secondary rounded-full border border-card flex items-center justify-center text-[10px]">
                      {emoji}
                    </div>
                  ))}
                  <div className="w-5 h-5 bg-primary rounded-full border border-card flex items-center justify-center text-[8px] text-white">
                    +99
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Desktop version - full showcase
  return (
    <div className="relative w-full max-w-lg mx-auto">
      {/* Main Dashboard Card */}
      <div className="relative bg-gradient-to-br from-card via-card to-secondary/50 rounded-3xl shadow-2xl border border-border/50 overflow-hidden">
        {/* Dashboard Header */}
        <div className="bg-gradient-to-r from-primary to-accent p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="text-white font-semibold">Seller Dashboard</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-success rounded-full animate-pulse" />
            <span className="text-white/80 text-sm">Live</span>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="p-6 space-y-4">
          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-secondary/50 rounded-xl p-4 animate-pulse-subtle">
              <p className="text-xs text-muted-foreground mb-1">Today's Orders</p>
              <p className="text-2xl font-bold text-foreground">{orderCount}</p>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 text-success" />
                <span className="text-xs text-success">+23%</span>
              </div>
            </div>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="text-xs text-muted-foreground mb-1">Earnings</p>
              <p className="text-2xl font-bold gradient-text">₹{earnings.toLocaleString()}</p>
              <div className="flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3 text-success" />
                <span className="text-xs text-success">0% commission</span>
              </div>
            </div>
          </div>

          {/* Live Notification */}
          <div className="relative h-16 overflow-hidden rounded-xl">
            {notifications.map((notification, index) => {
              const Icon = notification.icon;
              return (
                <div
                  key={index}
                  className={`absolute inset-0 flex items-center gap-3 px-4 ${notification.bg} rounded-xl transition-all duration-500 ${
                    index === activeNotification
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-full"
                  }`}
                >
                  <div className={`w-10 h-10 ${notification.bg} rounded-full flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${notification.color}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{notification.text}</p>
                    <p className="text-xs text-muted-foreground">Just now</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mini Product Cards */}
          <div className="flex gap-3 overflow-hidden">
            {[
              { emoji: "👗", name: "Silk Saree", price: "₹2,499" },
              { emoji: "💄", name: "Lipstick Set", price: "₹899" },
              { emoji: "🎨", name: "Art Print", price: "₹1,299" },
            ].map((product, i) => (
              <div
                key={i}
                className="flex-shrink-0 bg-background rounded-xl p-3 border border-border/50 animate-slide-left"
                style={{ animationDelay: `${i * 0.2}s` }}
              >
                <span className="text-2xl block mb-2">{product.emoji}</span>
                <p className="text-xs font-medium truncate w-16">{product.name}</p>
                <p className="text-xs text-primary font-bold">{product.price}</p>
              </div>
            ))}
          </div>

          {/* Community Preview */}
          <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="font-medium text-sm">Community Chat</p>
              <div className="flex -space-x-2">
                {["👩🏽", "👩🏻", "👩🏾", "👩"].map((emoji, i) => (
                  <div key={i} className="w-6 h-6 bg-secondary rounded-full border-2 border-card flex items-center justify-center text-xs">
                    {emoji}
                  </div>
                ))}
                <div className="w-6 h-6 bg-primary rounded-full border-2 border-card flex items-center justify-center text-xs text-white">
                  +99
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="bg-background/50 rounded-lg p-2 text-xs animate-fade-in">
                <span className="font-medium">Meera:</span> Just crossed ₹50K this month! 🎉
              </div>
              <div className="bg-background/50 rounded-lg p-2 text-xs animate-fade-in delay-200">
                <span className="font-medium">Priya:</span> Congrats! The workshop really helped 💪
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Badge */}
      <div className="absolute -top-4 -right-4 w-20 h-20 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg rotate-12 animate-float">
        <Award className="w-10 h-10 text-primary-foreground" />
      </div>

      {/* Floating Stats Card */}
      <div className="absolute -bottom-6 -left-6 bg-card rounded-xl shadow-lg p-4 border border-border/50 animate-float delay-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-success/20 rounded-full flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="font-semibold text-sm">Sales Growing</p>
            <p className="text-xs text-success">+127% this month</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const HeroSection = () => {
  const scrollToForm = () => {
    document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const openWhatsApp = () => {
    window.open("https://wa.me/918448991181?text=Hi, I want to sell on Sheconomy", "_blank");
  };

  return (
    <section className="relative min-h-screen flex items-center pt-28 sm:pt-32 md:pt-36 pb-16 sm:pb-20 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-secondary/40" />
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[300px] sm:w-[400px] lg:w-[600px] h-[300px] sm:h-[400px] lg:h-[600px] bg-gradient-to-br from-primary/20 to-accent/10 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/2 -left-40 w-[250px] sm:w-[350px] lg:w-[500px] h-[250px] sm:h-[350px] lg:h-[500px] bg-gradient-to-tr from-accent/15 to-primary/5 rounded-full blur-3xl animate-float delay-300" />
        <div className="absolute bottom-0 right-1/4 w-[200px] sm:w-[300px] lg:w-[400px] h-[200px] sm:h-[300px] lg:h-[400px] bg-primary/5 rounded-full blur-3xl" />
      </div>


      {/* Decorative elements */}
      <div className="absolute top-40 left-10 hidden lg:block">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent rotate-12 opacity-20 animate-float" />
      </div>
      <div className="absolute bottom-40 right-20 hidden lg:block">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent to-primary rotate-45 opacity-15 animate-float delay-500" />
      </div>
      
      <div className="section-container relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center">
          {/* Content */}
          <div className="space-y-6 sm:space-y-8">
            <div className="badge-premium animate-fade-in text-xs sm:text-sm">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>For Women Entrepreneurs</span>
            </div>
            
            {/* 0% Commission Banner */}
            <div className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-success/20 to-success/10 border-2 border-success/30 rounded-xl sm:rounded-2xl animate-slide-up delay-100">
              <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-success rounded-lg sm:rounded-xl shadow-lg animate-pulse-glow">
                <span className="text-success-foreground font-bold text-base sm:text-lg">0%</span>
              </div>
              <div>
                <p className="font-bold text-success text-base sm:text-lg">Zero Commission</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Keep 100% of your earnings</p>
              </div>
            </div>
            
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.15] text-foreground animate-slide-up delay-200">
              Build, Sell, and Grow Your Business{" "}
              <span className="gradient-text">Without Paying Any Commission</span>
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-xl leading-relaxed animate-slide-up delay-300">
              Sheconomy is a zero-commission ecommerce platform where women entrepreneurs sell directly, grow with a supportive community, and access real learning opportunities—all in one place.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 animate-slide-up delay-400">
              <Button 
                variant="hero" 
                size="xl" 
                onClick={scrollToForm}
                className="group text-base sm:text-lg h-14 sm:h-16 px-6 sm:px-10 rounded-xl sm:rounded-2xl animate-pulse-glow touch-target"
              >
                Create Seller Account
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button 
                variant="whatsapp" 
                size="xl" 
                onClick={openWhatsApp}
                className="h-14 sm:h-16 px-6 sm:px-8 rounded-xl sm:rounded-2xl text-base sm:text-lg touch-target"
              >
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                Chat on WhatsApp
              </Button>
            </div>
            
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-6 sm:pt-8 animate-slide-up delay-300">
              <div className="stat-card p-3 sm:p-6">
                <p className="text-xl sm:text-3xl md:text-4xl font-bold gradient-text">5K+</p>
                <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Active Sellers</p>
              </div>
              <div className="stat-card p-3 sm:p-6">
                <p className="text-xl sm:text-3xl md:text-4xl font-bold gradient-text">50K+</p>
                <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Happy Customers</p>
              </div>
              <div className="stat-card p-3 sm:p-6">
                <p className="text-xl sm:text-3xl md:text-4xl font-bold gradient-text">₹10Cr+</p>
                <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Seller Earnings</p>
              </div>
            </div>

            {/* Mobile Dashboard Showcase */}
            <div className="lg:hidden mt-8">
              <AnimatedPlatformShowcase isMobile />
            </div>
          </div>
          
          {/* Desktop Animated Platform Showcase */}
          <div className="relative hidden lg:block animate-scale-in delay-200">
            <AnimatedPlatformShowcase />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
