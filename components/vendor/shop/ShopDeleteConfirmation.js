"use client";

/**
 * Shop Delete Confirmation Component
 * Handles shop deletion with verification questions
 */

import { useState } from "react";
import { AlertTriangle, Trash2, X, Clock, Shield, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import useShopStore from "@/stores/shopStore";

export default function ShopDeleteConfirmation({
  shop,
  isOpen,
  onClose,
  onSuccess,
}) {
  const { isDeletingShop } = useShopStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [verificationAnswers, setVerificationAnswers] = useState({
    shopName: "",
    contactEmail: "",
    confirmDelete: "",
  });
  const [errors, setErrors] = useState({});

  // Verification questions based on shop data
  const verificationQuestions = [
    {
      id: "shopName",
      question: "What is your shop name?",
      expectedAnswer: shop?.shop_name,
      placeholder: "Enter your shop name exactly",
      hint: "This must match your registered shop name",
    },
    {
      id: "contactEmail",
      question: "What is your shop contact email?",
      expectedAnswer: shop?.shop_email,
      placeholder: "Enter your shop email",
      hint: "This must match your shop contact email",
    },
    {
      id: "confirmDelete",
      question: 'Type "DELETE MY SHOP" to confirm',
      expectedAnswer: "DELETE MY SHOP",
      placeholder: "Type DELETE MY SHOP",
      hint: "This confirms you want to permanently delete your shop",
    },
  ];

  const handleInputChange = (field, value) => {
    setVerificationAnswers((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validateCurrentStep = () => {
    const currentQuestion = verificationQuestions[currentStep - 1];
    const userAnswer = verificationAnswers[currentQuestion.id];
    const expectedAnswer = currentQuestion.expectedAnswer;

    if (!userAnswer.trim()) {
      setErrors({ [currentQuestion.id]: "This field is required" });
      return false;
    }

    // For shop name and email, check exact match (case insensitive)
    if (
      currentQuestion.id === "shopName" ||
      currentQuestion.id === "contactEmail"
    ) {
      if (
        userAnswer.toLowerCase().trim() !== expectedAnswer?.toLowerCase().trim()
      ) {
        setErrors({
          [currentQuestion.id]: "This does not match your shop information",
        });
        return false;
      }
    }

    // For confirmation text, check exact match (case sensitive)
    if (currentQuestion.id === "confirmDelete") {
      if (userAnswer.trim() !== expectedAnswer) {
        setErrors({
          [currentQuestion.id]: 'Please type exactly "DELETE MY SHOP"',
        });
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < verificationQuestions.length) {
        setCurrentStep(currentStep + 1);
        setErrors({});
      } else {
        handleDeleteShop();
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleDeleteShop = async () => {
    toast({
      title: "Shop Deletion Scheduled",
      description:
        "Your shop will be deleted in 5 days. You can cancel this action from your settings.",
      variant: "destructive",
    });

    // Call onSuccess callback if provided
    if (typeof onSuccess === "function") {
      onSuccess();
    } else {
      onClose();
    }
  };

  const handleClose = () => {
    if (!isDeletingShop) {
      setCurrentStep(1);
      setVerificationAnswers({
        shopName: "",
        contactEmail: "",
        confirmDelete: "",
      });
      setErrors({});
      onClose();
    }
  };

  const currentQuestion = verificationQuestions[currentStep - 1];
  const isLastStep = currentStep === verificationQuestions.length;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center text-red-600">
            <AlertTriangle className="w-5 h-5 mr-2" />
            Delete Shop
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. Please verify your identity.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Warning Banner */}
          <Card className="bg-red-50 border-red-200">
            <CardContent className="p-3">
              <div className="flex items-start space-x-3">
                <Shield className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-red-800 text-sm">
                    Critical Action
                  </h4>
                  <p className="text-xs text-red-700 mt-1">
                    Your shop will be scheduled for deletion in 5 days. You can
                    cancel during this time.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Progress Indicator */}
          <div className="flex justify-center space-x-2">
            {verificationQuestions.map((_, index) => (
              <div
                key={index}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                  index + 1 < currentStep
                    ? "bg-green-100 text-green-700"
                    : index + 1 === currentStep
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-500"
                }`}
              >
                {index + 1 < currentStep ? (
                  <Check className="w-3 h-3" />
                ) : (
                  index + 1
                )}
              </div>
            ))}
          </div>

          {/* Current Question */}
          <div className="space-y-3">
            <div>
              <Label className="text-sm font-medium">
                Step {currentStep} of {verificationQuestions.length}
              </Label>
              <p className="text-gray-600 mt-1 text-sm">
                {currentQuestion.question}
              </p>
            </div>

            <div>
              <Input
                value={verificationAnswers[currentQuestion.id]}
                onChange={(e) =>
                  handleInputChange(currentQuestion.id, e.target.value)
                }
                placeholder={currentQuestion.placeholder}
                className={errors[currentQuestion.id] ? "border-red-500" : ""}
                autoFocus
              />
              {errors[currentQuestion.id] && (
                <p className="text-xs text-red-600 mt-1">
                  {errors[currentQuestion.id]}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                {currentQuestion.hint}
              </p>
            </div>
          </div>

          {/* Shop Name Only - No other sensitive info */}
          <Card className="bg-gray-50">
            <CardContent className="p-3">
              <h4 className="font-medium text-sm mb-1">Deleting Shop:</h4>
              <div className="text-sm">
                <span className="font-medium">{shop?.shop_name}</span>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={currentStep === 1 ? handleClose : handlePrevious}
              disabled={isDeletingShop}
            >
              {currentStep === 1 ? "Cancel" : "Previous"}
            </Button>

            <Button
              onClick={handleNext}
              variant={isLastStep ? "destructive" : "default"}
              size="sm"
              disabled={isDeletingShop}
            >
              {isLastStep ? (
                <>
                  <Trash2 className="w-3 h-3 mr-2" />
                  Schedule Deletion
                </>
              ) : (
                "Next"
              )}
            </Button>
          </div>

          {/* Final Warning - Only on last step */}
          {isLastStep && (
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-3">
                <div className="flex items-start space-x-3">
                  <Clock className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-yellow-800 text-sm">
                      5-Day Grace Period
                    </h4>
                    <p className="text-xs text-yellow-700 mt-1">
                      You have 5 days to cancel this action from your shop
                      settings.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
