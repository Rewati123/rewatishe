import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Priya Sharma",
    business: "Handcrafted Jewelry",
    location: "Mumbai",
    image: "👩🏽‍💼",
    quote: "Moving from Instagram to Sheconomy was the best decision. I used to lose 15-20% in commissions on other platforms. Now I keep everything I earn, and the community support is incredible!",
    stats: "₹3.5L monthly sales",
  },
  {
    name: "Ananya Reddy",
    business: "Organic Skincare",
    location: "Bangalore",
    image: "👩🏻‍🔬",
    quote: "The live workshops helped me understand pricing and branding. I learned directly from women who built successful businesses. My sales doubled in 3 months!",
    stats: "200% growth",
  },
  {
    name: "Fatima Khan",
    business: "Home Baked Goods",
    location: "Delhi",
    image: "👩🏽‍🍳",
    quote: "As a home baker, I struggled with visibility on big marketplaces. Sheconomy connected me with buyers who genuinely want to support women-owned brands. The co-work feature helped me find a packaging supplier!",
    stats: "500+ orders/month",
  },
  {
    name: "Meera Patel",
    business: "Ethnic Fashion",
    location: "Ahmedabad",
    image: "👩🏽‍🎨",
    quote: "Zero commission means I can price competitively while still making good margins. The community chat is like having a support group of fellow entrepreneurs who understand my challenges.",
    stats: "₹5L+ earnings",
  },
];

const TestimonialsSection = () => {
  return (
    <section className="py-16 sm:py-20 md:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/30 to-background" />
      <div className="absolute top-1/2 left-0 w-48 sm:w-72 md:w-96 h-48 sm:h-72 md:h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-48 sm:w-72 md:w-96 h-48 sm:h-72 md:h-96 bg-accent/5 rounded-full blur-3xl -translate-y-1/2" />
      
      <div className="section-container relative z-10">
        <div className="text-center mb-10 sm:mb-12 md:mb-16 animate-fade-in">
          <div className="badge-premium mb-4 sm:mb-6 inline-flex text-xs sm:text-sm">
            <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Success Stories</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4">
            Hear From Our <span className="gradient-text">Sellers</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2">
            Real women, real businesses, real success stories from the Sheconomy community
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
          {testimonials.map((testimonial, index) => (
            <div 
              key={testimonial.name}
              className="group card-elevated p-5 sm:p-6 md:p-8 animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Quote Icon */}
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary/10 to-accent/10 rounded-lg sm:rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <Quote className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              
              {/* Quote */}
              <p className="text-foreground text-sm sm:text-base md:text-lg leading-relaxed mb-4 sm:mb-6">
                "{testimonial.quote}"
              </p>
              
              {/* Rating */}
              <div className="flex items-center gap-0.5 sm:gap-1 mb-4 sm:mb-6">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-accent text-accent" />
                ))}
              </div>
              
              {/* Author */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="w-11 h-11 sm:w-14 sm:h-14 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full flex items-center justify-center text-2xl sm:text-3xl flex-shrink-0">
                    {testimonial.image}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-foreground text-sm sm:text-base truncate">{testimonial.name}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{testimonial.business}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">{testimonial.location}</p>
                  </div>
                </div>
                
                {/* Stats Badge */}
                <div className="hidden sm:block flex-shrink-0">
                  <span className="inline-block px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-success/10 to-success/5 text-success text-xs sm:text-sm font-semibold rounded-full border border-success/20">
                    {testimonial.stats}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
