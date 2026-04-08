"use client";

import { Button } from "@/components/ui/button";
import { MessageCircle, Menu, X } from "lucide-react";
import { useState } from "react";
import Image from "next/image";
import { Logo } from "@/components/logo";
import { supabase } from "@/lib/supabase";

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToForm = () => {
    document
      .getElementById("application-form")
      ?.scrollIntoView({ behavior: "smooth" });
    setIsMobileMenuOpen(false);
  };

  const openWhatsApp = () => {
    window.open(
      "https://wa.me/918448991181?text=Hi, I want to sell on Sheconomy",
      "_blank"
    );
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-b border-border/30 safe-area-top">
      <div className="section-container">
        <div className="flex items-center justify-between h-16 md:h-18">
          
          {/* Desktop Logo */}
          <div className="hidden md:block">
            <Logo />
          </div>

          {/* Mobile Logo */}
          <div className="md:hidden">
            <Image
              src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-logo/80x80.png"
              alt="Sheconomy Logo"
              width={40}
              height={40}
              className="rounded-md"
            />
          </div>

          {/* Desktop CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={openWhatsApp}
              className="rounded-full"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>

            <Button
              variant="hero"
              size="sm"
              onClick={scrollToForm}
              className="rounded-full px-5"
            >
              Apply Now
            </Button>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-secondary"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-border/30 animate-slide-up">
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                size="default"
                onClick={openWhatsApp}
                className="justify-start rounded-xl"
              >
                <MessageCircle className="w-4 h-4 mr-3" />
                Chat on WhatsApp
              </Button>

              <Button
                variant="hero"
                size="default"
                onClick={scrollToForm}
                className="rounded-xl"
              >
                Apply as Seller
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;