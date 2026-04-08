


import { MessageCircle, Mail, Phone } from "lucide-react";

const SellerFooter = () => {
  return (
    <footer className="py-10 sm:py-12 bg-foreground text-background safe-area-bottom">
      <div className="section-container">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mb-8">
          {/* Brand */}
          <div>
            <div className="flex items-center mb-4">
              <img 
                src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-logo/logo.png"
                alt="Sheconomy Logo"
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
              />
            </div>
            <p className="text-background/70 text-xs sm:text-sm">
              Empowering women entrepreneurs to build and grow their online businesses.
            </p>
          </div>
          
          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Quick Links</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-background/70">
              <li><a href="https://www.sheconomy.in/" target="_blank" rel="noopener noreferrer" className="hover:text-background transition-colors touch-target inline-block py-1">Shop on Sheconomy</a></li>
              <li><a href="https://www.sheconomy.in/commerce" target="_blank" rel="noopener noreferrer" className="hover:text-background transition-colors touch-target inline-block py-1">Browse Products</a></li>
              <li><a href="https://radio.sheconomy.in/" target="_blank" rel="noopener noreferrer" className="hover:text-background transition-colors touch-target inline-block py-1">Sheconomy Radio</a></li>
              <li><a href="https://www.sheconomy.in/category/skill-training-and-hobbies" target="_blank" rel="noopener noreferrer" className="hover:text-background transition-colors touch-target inline-block py-1">Skill Training</a></li>
            </ul>
          </div>
          
          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Contact Us</h4>
            <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm text-background/70">
              <li className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <a href="https://wa.me/918448991181" className="hover:text-background transition-colors touch-target py-1">
                  WhatsApp Support
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <a href="mailto:info@sheconomy.in" className="hover:text-background transition-colors touch-target py-1">
                  info@sheconomy.in
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <a href="tel:+918448991181" className="hover:text-background transition-colors touch-target py-1">
                  +91 84489 91178
                </a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="pt-6 sm:pt-8 border-t border-background/10 text-center text-xs sm:text-sm text-background/50">
          <p>© {new Date().getFullYear()} Sheconomy. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default SellerFooter;
