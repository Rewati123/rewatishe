import { AlertCircle, Heart, Lightbulb } from "lucide-react";

const IntroductionSection = () => {
  return (
    <section className="py-12 sm:py-16 md:py-20 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/20 to-background" />
      
      <div className="section-container relative z-10">
        <div className="max-w-4xl mx-auto">
          {/* Problem Statement */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-destructive/10 text-destructive rounded-full mb-4 sm:mb-6">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="text-xs sm:text-sm font-medium">The Problem</span>
            </div>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-muted-foreground leading-relaxed px-2">
              Selling online should not mean losing a share of your income or building your business alone. 
              Many women entrepreneurs rely on social media or large marketplaces that{" "}
              <span className="text-foreground font-semibold">charge commissions</span>,{" "}
              <span className="text-foreground font-semibold">limit visibility</span>, and offer{" "}
              <span className="text-foreground font-semibold">no real support</span>.
            </p>
          </div>

          {/* Solution Divider */}
          <div className="flex items-center justify-center gap-3 sm:gap-4 my-8 sm:my-12 animate-slide-up delay-100">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-primary/30" />
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center shadow-lg">
              <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
            </div>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-primary/30" />
          </div>

          {/* Solution Statement */}
          <div className="text-center animate-slide-up delay-200">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-success/10 text-success rounded-full mb-4 sm:mb-6">
              <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="text-xs sm:text-sm font-medium">The Solution</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6">
              Sheconomy is designed to <span className="gradient-text">change that</span>.
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto px-2">
              We provide women-led businesses with a{" "}
              <span className="text-foreground font-semibold">commission-free selling platform</span>,{" "}
              <span className="text-foreground font-semibold">free community access</span>, and opportunities to{" "}
              <span className="text-foreground font-semibold">learn directly from experienced women entrepreneurs</span>
              —helping sellers grow with confidence and control.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default IntroductionSection;
