// components/sellerlanding/SuccessModal.jsx
"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, ExternalLink, X, Shield } from "lucide-react";

const SuccessModal = ({ isOpen, onClose, shopData, userData }) => {
  if (!isOpen) return null;

  const goToDashboard = () => {
    onClose();
    window.location.href = '/vendor/dashboard';
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[10000] flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-background to-secondary/30 border border-border rounded-2xl max-w-md w-full mx-auto overflow-hidden animate-scale-in">
        <div className="relative p-6 sm:p-8">
          <button
            onClick={goToDashboard}
            className="absolute right-4 top-4 p-2 rounded-full hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="w-20 h-20 bg-gradient-to-br from-success to-success/80 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <CheckCircle2 className="w-10 h-10 text-success-foreground" />
          </div>
          
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-center mb-4">
            Thank You! 🎉
          </h2>
          
          <p className="text-muted-foreground text-center mb-6 text-lg">
            Your seller account has been created successfully!
          </p>
          
          <div className="bg-success/5 border border-success/20 rounded-xl p-4 mb-6">
            <h3 className="font-display text-lg font-bold mb-3 text-success">Shop Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shop Name:</span>
                <span className="font-medium">{shopData?.shop_name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Category:</span>
                <span className="font-medium">{userData?.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-medium text-success">Active</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground mb-6">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              <span>Verified Account</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Women Entrepreneur</span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-secondary/20 border-t border-border">
          <Button
            onClick={goToDashboard}
            className="w-full h-12 text-lg rounded-xl gap-3"
            variant="hero"
          >
            <ExternalLink className="w-5 h-5" />
            Go to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;