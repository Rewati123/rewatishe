"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Priya Sharma",
    location: "Mumbai",
    rating: 5,
    text: "Found the most beautiful handmade jewelry! Knowing my purchase supports a woman entrepreneur makes it even more special.",
    avatar: "PS",
  },
  {
    name: "Ananya Reddy",
    location: "Bangalore",
    rating: 5,
    text: "The quality of products here is amazing. Direct communication with sellers gives so much confidence in my purchases.",
    avatar: "AR",
  },
  {
    name: "Meera Patel",
    location: "Delhi",
    rating: 5,
    text: "Zero commission means I get great prices while sellers earn fairly. It's a win-win! Love this platform.",
    avatar: "MP",
  },
];

const SocialProof = () => {
  return (
    <>
      <style jsx>{`
        .text-primary {
          color: #da1d5c;
        }
        
        .text-accent {
          color: #eb5b4c;
        }
        
        .fill-accent {
          fill: #eb5b4c;
        }
        
        .bg-muted\/50 {
          background-color: rgba(252, 246, 247);
        }
        
        .bg-card {
          background-color: #ffffff;
        }
        
        .border-border {
          border-color: #e5e7eb;
        }
        
        .text-foreground {
          color: #1f2937;
        }
        
        .text-muted-foreground {
          color: #6b7280;
        }
        
        .gradient-primary {
          background: linear-gradient(135deg, #da1d5c 0%, #eb5b4c 100%);
        }
        
        .text-primary-foreground {
          color: #ffffff;
        }
        
        .shadow-soft {
          box-shadow: 0 4px 20px -4px rgba(218, 29, 92, 0.15);
        }
        
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    
      <section className="py-10 sm:py-12 md:py-16 bg-muted/50">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-6 sm:mb-8 md:mb-10"
          >
            <div className="flex items-center justify-center gap-0.5 sm:gap-1 mb-2">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 sm:w-6 sm:h-6 text-accent fill-accent" />
              ))}
            </div>
            <p className="text-base sm:text-lg font-medium text-foreground">
              Rated 4.9/5 by <span className="text-primary">10,000+</span> happy shoppers
            </p>
          </motion.div>

          {/* Mobile: Horizontal scroll, Tablet/Desktop: Grid */}
          <div className="md:grid md:grid-cols-3 md:gap-6 hidden">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-card p-5 sm:p-6 rounded-2xl border border-border shadow-soft"
              >
                <div className="flex items-center gap-1 mb-3 sm:mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent fill-accent" />
                  ))}
                </div>
                <p className="text-foreground mb-3 sm:mb-4 leading-relaxed text-sm sm:text-base">"{testimonial.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-semibold text-xs sm:text-sm">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-foreground text-sm sm:text-base">{testimonial.name}</div>
                    <div className="text-xs sm:text-sm text-muted-foreground">{testimonial.location}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Mobile: Horizontal scrollable cards */}
          <div className="md:hidden -mx-4 px-4 overflow-x-auto scrollbar-hide">
            <div className="flex gap-4 pb-2" style={{ width: "max-content" }}>
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial.name}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-card p-4 rounded-2xl border border-border shadow-soft w-[280px] flex-shrink-0"
                >
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 text-accent fill-accent" />
                    ))}
                  </div>
                  <p className="text-foreground mb-3 leading-relaxed text-sm">"{testimonial.text}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-semibold text-xs">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-sm">{testimonial.name}</div>
                      <div className="text-xs text-muted-foreground">{testimonial.location}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default SocialProof;