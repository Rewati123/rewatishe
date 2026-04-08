import { Percent, Store, Users, GraduationCap, Handshake, Target, ArrowRight } from "lucide-react";

const benefits = [
  {
    icon: Percent,
    title: "Zero Commission, Always",
    description: "You keep 100% of your earnings. No commissions, no onboarding fees, and no hidden charges.",
    highlight: "0% Commission",
  },
  {
    icon: Store,
    title: "Your Own Online Store",
    description: "Create and manage your store, list products, set prices, and handle orders independently.",
    highlight: "Full Control",
  },
  {
    icon: Users,
    title: "Free Community Access",
    description: "Every seller gets access to the Sheconomy community, including chat features to connect, collaborate, and learn from fellow women entrepreneurs.",
    highlight: "Free Access",
  },
  {
    icon: GraduationCap,
    title: "Learn From Women Who've Built Businesses",
    description: "Attend live classes, workshops, and sessions conducted by successful women entrepreneurs sharing practical knowledge and real experiences.",
    highlight: "Live Classes",
  },
  {
    icon: Handshake,
    title: "Co-Work & Collaborate",
    description: "Use the co-work section to exchange ideas, form partnerships, and grow alongside like-minded business owners.",
    highlight: "Networking",
  },
  {
    icon: Target,
    title: "Reach the Right Buyers",
    description: "Connect with buyers who actively prefer shopping from women-owned brands.",
    highlight: "Targeted Reach",
  },
];

const BenefitsSection = () => {
  return (
    <section className="py-16 sm:py-20 md:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/50 via-secondary/30 to-background" />
      <div className="absolute top-0 right-0 w-48 sm:w-72 md:w-96 h-48 sm:h-72 md:h-96 bg-primary/5 rounded-full blur-3xl" />
      
      <div className="section-container relative z-10">
        <div className="text-center mb-10 sm:mb-12 md:mb-16 animate-fade-in">
          <div className="badge-premium mb-4 sm:mb-6 inline-flex text-xs sm:text-sm">
            <span>Why Sell on Sheconomy</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4">
            Everything You Need to <span className="gradient-text">Succeed</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2">
            Selling online should not mean losing a share of your income or building your business alone. Sheconomy is designed to change that.
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {benefits.map((benefit, index) => (
            <div 
              key={benefit.title}
              className="group relative animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="card-elevated p-5 sm:p-6 md:p-8 h-full flex flex-col">
                {/* Highlight badge */}
                <div className="absolute -top-2.5 sm:-top-3 left-4 sm:left-6">
                  <span className="inline-block px-2.5 sm:px-3 py-0.5 sm:py-1 bg-gradient-to-r from-primary to-accent text-primary-foreground text-[10px] sm:text-xs font-semibold rounded-full shadow-lg">
                    {benefit.highlight}
                  </span>
                </div>
                
                {/* Icon */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl sm:rounded-2xl flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-300">
                  <benefit.icon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-primary" />
                </div>
                
                {/* Content */}
                <h3 className="font-display text-base sm:text-lg md:text-xl font-bold mb-2 sm:mb-3">{benefit.title}</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed flex-grow">{benefit.description}</p>
                
                {/* Learn more */}
                <div className="mt-4 sm:mt-6 flex items-center text-primary font-medium text-xs sm:text-sm group-hover:gap-2 transition-all touch-target">
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BenefitsSection;
