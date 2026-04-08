"use client";
import { motion } from "framer-motion";
import { Heart, Store, MessageCircle, Users, Sparkles, CheckCircle } from "lucide-react";

const benefits = [
  {
    icon: Heart,
    title: "Support Women Directly",
    description: "100% of your payment goes to the seller. No hidden fees, no commissions.",
    highlight: "Zero Commission",
  },
  {
    icon: Store,
    title: "Discover Unique Products",
    description: "Handpicked items from verified women-owned businesses you won't find elsewhere.",
    highlight: "500+ Sellers",
  },
  {
    icon: MessageCircle,
    title: "Direct Communication",
    description: "Chat directly with sellers for custom orders, questions, or special requests.",
    highlight: "Real Connection",
  },
  {
    icon: Users,
    title: "Join Our Community",
    description: "Access exclusive sessions, workshops, and connect with like-minded shoppers.",
    highlight: "Free Access",
  },
  {
    icon: Sparkles,
    title: "Meaningful Impact",
    description: "Every purchase empowers a woman entrepreneur to grow her sustainable business.",
    highlight: "Real Impact",
  },
  {
    icon: CheckCircle,
    title: "Verified & Trusted",
    description: "All sellers are verified women entrepreneurs with quality products.",
    highlight: "100% Verified",
  },
];

const WhyShop = () => {
  return (
    <>
      <style jsx>{`
        .text-gradient {
          background: linear-gradient(to right, #da1d5c, #eb5b4c);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .gradient-primary {
          background: linear-gradient(135deg, #da1d5c 0%, #eb5b4c 100%);
        }
        
        .shadow-button {
          box-shadow: 0 4px 14px -2px rgba(218, 29, 92, 0.4);
        }
       
        
        .hover\:shadow-card:hover {
          box-shadow: 0 8px 30px -8px rgba(218, 29, 92, 0.12);


        }
      `}</style>
    
      <section id="why" className="py-12 sm:py-16 md:py-20 bg-white relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-48 sm:w-72 md:w-96 h-48 sm:h-72 md:h-96 bg-secondary/20 rounded-full blur-3xl -translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-32 sm:w-48 md:w-64 h-32 sm:h-48 md:h-64 bg-accent/10 rounded-full blur-3xl translate-y-1/2" />
      
      <div className="container relative z-10 px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8 sm:mb-12 md:mb-16"
        >
          <span className="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-4">
            WHY CHOOSE US
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-3 sm:mb-4">
            Why Shop on <span className="text-gradient">Sheconomy?</span>
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto px-2">
            Every product comes from a woman-led business. When you shop here, you support independent entrepreneurs — not mass sellers.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
          {benefits.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group p-4 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-card transition-all duration-300 relative overflow-hidden"
            >
              {/* Highlight badge */}
              <div className="absolute top-3 sm:top-4 right-3 sm:right-4">
                <span className="px-2 py-0.5 sm:py-1 rounded-full bg-accent/10 text-accent text-[10px] sm:text-xs font-semibold">
                  {benefit.highlight}
                </span>
              </div>
              
              <div className="w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg sm:rounded-xl gradient-primary flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300 shadow-button">
                <benefit.icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-white" />
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-semibold text-foreground mb-1.5 sm:mb-2 pr-16 sm:pr-20">
                {benefit.title}
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground">
                {benefit.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
    </>
  );
};

export default WhyShop;