// components/sellerlanding/PopupApplication.jsx
"use client";

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import ApplicationForm from './ApplicationForm';

const PopupApplication = ({ isOpen, onClose }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Become a Seller Application</DialogTitle>
          <DialogDescription>
            Complete the application form to become a seller on Sheconomy
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[90vh]">
          <div className="p-6">
            <ApplicationForm isPopup={true} onClose={onClose} />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default PopupApplication;