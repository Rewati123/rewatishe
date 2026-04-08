import { Heart } from "lucide-react";
// import sheconomyLogo from "@/assets/sheconomy-logo.png";

const Footerbuyer = () => {
  return (
    <footer className="py-8 sm:py-10 md:py-12 bg-foreground">
      <div className="container px-4 sm:px-6">
        <div className="flex flex-col items-center gap-5 sm:gap-6 md:flex-row md:justify-between">
          {/* Logo */}
          {/* <div className="flex items-center gap-2">
            <img src={sheconomyLogo} alt="Sheconomy" className="h-8 sm:h-10 w-auto brightness-0 invert" />
          </div> */}

          {/* Links */}
          <div className="flex items-center gap-4 sm:gap-6">
            <a href="#" className="text-background/70 hover:text-background transition-colors text-xs sm:text-sm">
              Privacy Policy
            </a>
            <a href="#" className="text-background/70 hover:text-background transition-colors text-xs sm:text-sm">
              Terms of Service
            </a>
            <a href="#" className="text-background/70 hover:text-background transition-colors text-xs sm:text-sm">
              Contact
            </a>
          </div>

          {/* Made with love */}
          <div className="flex items-center gap-1 text-xs sm:text-sm text-background/70">
            Made with <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary fill-primary" /> for women entrepreneurs
          </div>
        </div>

        <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-background/10 text-center">
          <p className="text-xs sm:text-sm text-background/50">
            © {new Date().getFullYear()} Sheconomy. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footerbuyer;
