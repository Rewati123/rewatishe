import { Shield, Percent, Award, Headphones } from "lucide-react";

const trustPoints = [
  {
    icon: Percent,
    title: "Zero Commission Platform",
    description: "Keep 100% of your earnings. No hidden fees, no commissions, ever.",
    stat: "0% Fee",
  },
  {
    icon: Award,
    title: "Full Ownership",
    description: "Full ownership of your brand and customers. Build your business on your terms.",
    stat: "Your Brand",
  },
  {
    icon: Headphones,
    title: "Dedicated Support",
    description: "Dedicated onboarding and platform support to help you succeed from day one.",
    stat: "24/7 Help",
  },
];

const TrustSection = () => {
  return (
    <section className="py-16 sm:py-20 md:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] sm:w-[600px] md:w-[800px] h-[400px] sm:h-[600px] md:h-[800px] bg-gradient-to-br from-primary/10 to-accent/10 rounded-full blur-3xl opacity-50" />
      
      <div className="section-container relative z-10">
        <div className="text-center mb-10 sm:mb-12 md:mb-16 animate-fade-in">
          <div className="badge-premium mb-4 sm:mb-6 inline-flex text-xs sm:text-sm">
            <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Your Success, Our Priority</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4">
            Trust & <span className="gradient-text">Transparency</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2">
            We believe in complete transparency and supporting your success at every step
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {trustPoints.map((point, index) => (
            <div 
              key={point.title}
              className="group card-elevated p-4 sm:p-5 md:p-6 animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 bg-gradient-to-br from-primary/10 to-accent/10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                  <point.icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
                    <h3 className="font-display text-sm sm:text-base md:text-lg font-bold truncate">{point.title}</h3>
                    <span className="text-[10px] sm:text-xs font-semibold text-primary bg-primary/10 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full flex-shrink-0">
                      {point.stat}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{point.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustSection;
