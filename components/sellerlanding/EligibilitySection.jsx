import { CheckCircle2, Sparkles } from "lucide-react";

const eligibilityCriteria = [
  {
    text: "Women entrepreneurs and small business owners",
    highlight: "Primary audience",
  },
  {
    text: "Home-based sellers and independent brands",
    highlight: "Independent sellers",
  },
  {
    text: "Fashion, beauty, wellness, handmade, food, and lifestyle businesses",
    highlight: "Popular categories",
  },
  {
    text: "Sellers looking to move beyond social media selling",
    highlight: "Growth focused",
  },
];

const categories = [
  { emoji: "👗", name: "Fashion", color: "from-pink-500/20 to-rose-500/20" },
  { emoji: "💄", name: "Beauty", color: "from-purple-500/20 to-pink-500/20" },
  { emoji: "🧘", name: "Wellness", color: "from-green-500/20 to-emerald-500/20" },
  { emoji: "🎨", name: "Handmade", color: "from-orange-500/20 to-amber-500/20" },
  { emoji: "🍪", name: "Food", color: "from-amber-500/20 to-yellow-500/20" },
  { emoji: "✨", name: "Lifestyle", color: "from-purple-500/20 to-indigo-500/20" },
];

const EligibilitySection = () => {
  return (
    <section className="py-16 sm:py-20 md:py-24 relative overflow-hidden">
      <div className="section-container">
        <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center">
          {/* Content */}
          <div className="animate-slide-up">
            <div className="badge-premium mb-4 sm:mb-6 inline-flex text-xs sm:text-sm">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Perfect For You</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6">
              Who Can <span className="gradient-text">Join</span>
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base md:text-lg mb-6 sm:mb-8 md:mb-10 leading-relaxed">
              Sheconomy welcomes women-owned businesses ready to grow with a supportive community and reach more customers.
            </p>
            
            <div className="space-y-3 sm:space-y-4">
              {eligibilityCriteria.map((criteria, index) => (
                <div 
                  key={criteria.text}
                  className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-gradient-to-r from-secondary/80 to-secondary/40 rounded-xl sm:rounded-2xl border border-border/50 hover:border-primary/30 transition-colors animate-slide-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-accent rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <span className="text-foreground font-semibold text-sm sm:text-base">{criteria.text}</span>
                  </div>
                  <span className="text-[10px] sm:text-xs font-medium text-primary bg-primary/10 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full hidden md:block">
                    {criteria.highlight}
                  </span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Categories Grid */}
          <div className="relative animate-scale-in delay-200">
            <div className="relative">
              {/* Background decoration */}
              <div className="absolute -inset-4 bg-gradient-to-br from-primary/10 to-accent/10 rounded-[1.5rem] sm:rounded-[2rem] blur-2xl" />
              
              <div className="relative bg-card/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-border/50 p-5 sm:p-6 md:p-8">
                <h3 className="font-display text-lg sm:text-xl md:text-2xl font-bold mb-4 sm:mb-6 text-center">Popular Categories</h3>
                
                <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4">
                  {categories.map((category, index) => (
                    <div 
                      key={category.name}
                      className={`bg-gradient-to-br ${category.color} p-3 sm:p-4 md:p-6 rounded-xl sm:rounded-2xl text-center hover:scale-105 transition-transform duration-300 cursor-pointer touch-target`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <span className="text-2xl sm:text-3xl md:text-4xl mb-1 sm:mb-2 block">{category.emoji}</span>
                      <span className="text-[10px] sm:text-xs md:text-sm font-medium text-foreground">{category.name}</span>
                    </div>
                  ))}
                </div>
                
                <p className="text-center text-xs sm:text-sm text-muted-foreground mt-4 sm:mt-6">
                  + Many more categories supported
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EligibilitySection;
