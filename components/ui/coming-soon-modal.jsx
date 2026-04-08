"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, Sparkles } from "lucide-react";

export function ComingSoonModal({ isOpen, onClose, featureName }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-center justify-center">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            Coming Soon
            <Sparkles className="h-5 w-5 text-yellow-500" />
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4 py-6">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <Clock className="w-8 h-8 text-white" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-gray-800">
              {featureName} is coming soon!
            </h3>
            <p className="text-gray-600 text-sm">
              We're planning to bring you this amazing feature. Stay tuned for updates!
            </p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-gradient-to-r from-gray-300 to-gray-400 h-2 rounded-full w-1/12"></div>
          </div>
          <p className="text-xs text-gray-500">In Planning Phase</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
