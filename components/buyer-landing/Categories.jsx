"use client";


import { motion } from "framer-motion";
import { Shirt, Sparkles, Home, Gift, ArrowRight } from "lucide-react";

const categories = [
  {
    icon: Shirt,
    title: "Fashion & Accessories",
    description: "Clothing, jewelry, bags, and unique fashion pieces from women designers.",
    products: "2,500+",
    color: "from-primary to-primary/80",
  },
  {
    icon: Sparkles,
    title: "Beauty & Wellness",
    description: "Skincare, cosmetics, and wellness products crafted by women entrepreneurs.",
    products: "1,800+",
    color: "from-accent to-accent/80",
  },
  {
    icon: Home,
    title: "Home Décor & Handmade",
    description: "Artisanal home goods, decor, and handcrafted treasures.",
    products: "3,200+",
    color: "from-secondary to-primary/60",
  },
  {
    icon: Gift,
    title: "Lifestyle & Gifting",
    description: "Unique gifts, stationery, and lifestyle products for every occasion.",
    products: "2,000+",
    color: "from-primary to-accent",
  },
];

const Categories = () => {
  const scrollToSignup = () => {
    document.getElementById("signup")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <style jsx>{`
        .text-gradient {
          background: linear-gradient(to right, #da1d5c, #eb5b4c);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .gradient-soft {
          background: linear-gradient(135deg, hsl(349, 76%, 95%) 0%, hsl(18, 88%, 95%) 100%);
        }
      `}</style>
    
      <section id="categories" className="py-12 sm:py-16 md:py-20 gradient-soft relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-1/2 left-0 w-36 sm:w-52 md:w-72 h-36 sm:h-52 md:h-72 bg-primary/5 rounded-full blur-3xl -translate-x-1/2" />
      <div className="absolute bottom-0 right-0 w-48 sm:w-72 md:w-96 h-48 sm:h-72 md:h-96 bg-accent/5 rounded-full blur-3xl translate-x-1/2" />
      
      <div className="container relative z-10 px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8 sm:mb-12 md:mb-16"
        >
          <span className="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-4">
            SHOP BY CATEGORY
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-3 sm:mb-4">
            Explore <span className="text-gradient">Product Categories</span>
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto px-2">
            Discover unique products across various categories, all from verified women-owned businesses.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 mb-6 sm:mb-8 md:mb-10">
          {categories.map((category, index) => (
            <motion.div
              key={category.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group relative p-4 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl bg-card border border-border overflow-hidden hover:shadow-card transition-all duration-300 cursor-pointer active:scale-[0.98]"
              onClick={scrollToSignup}
            >
              {/* Background gradient on hover */}
              <div className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
              
              <div className="relative z-10 flex items-start gap-3 sm:gap-4 md:gap-6">
                <div className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br ${category.color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-button`}>
                  <category.icon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 mb-1.5 sm:mb-2">
                    <h3 className="text-base sm:text-lg md:text-xl font-semibold text-foreground group-hover:text-primary transition-colors">
                      {category.title}
                    </h3>
                    <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-muted text-muted-foreground text-xs sm:text-sm font-medium w-fit">
                      {category.products} items
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-muted-foreground mb-2 sm:mb-3 line-clamp-2">
                    {category.description}
                  </p>
                  <div className="flex items-center text-primary font-medium text-xs sm:text-sm group-hover:gap-2 transition-all">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Category stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-card rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 border border-border shadow-soft"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary mb-0.5 sm:mb-1">10K+</div>
              <div className="text-xs sm:text-sm text-muted-foreground">Total Products</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-accent mb-0.5 sm:mb-1">500+</div>
              <div className="text-xs sm:text-sm text-muted-foreground">Verified Sellers</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary mb-0.5 sm:mb-1">50+</div>
              <div className="text-xs sm:text-sm text-muted-foreground">Cities Served</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-accent mb-0.5 sm:mb-1">4.9★</div>
              <div className="text-xs sm:text-sm text-muted-foreground">Avg. Rating</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
    </>
  );
};

export default Categories;