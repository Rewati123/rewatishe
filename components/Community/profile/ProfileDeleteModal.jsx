"use client";

/**
 * Profile Delete Confirmation Component
 * Handles profile soft deletion with verification questions and terms
 */

import { useState } from "react";
import { AlertTriangle, Trash2, X, Clock, Shield, Check, UserX } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/use-toast";
import useProfileStore from "@/stores/profilesStore";
import useAuthStore from "@/stores/authStore";

export default function ProfileDeleteModal({ profile, isOpen, onClose }) {
  const { isLoading, softDeleteProfile } = useProfileStore();
  const { profile: currentUser } = useAuthStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [verificationAnswers, setVerificationAnswers] = useState({
    fullName: "",
    email: "",
    confirmDelete: "",
  });
  const [errors, setErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState({
    dataRetention: false,
    accountRecovery: false,
    finalConfirmation: false,
  });

  // Verification questions based on profile data
  const verificationQuestions = [
    {
      id: "fullName",
      question: "What is your full name?",
      expectedAnswer: profile?.full_name,
      placeholder: "Enter your full name exactly",
      hint: "This must match your registered profile name",
    },
    {
      id: "email",
      question: "What is your account email?",
      expectedAnswer: profile?.email,
      placeholder: "Enter your account email",
      hint: "This must match your account email address",
    },
    {
      id: "confirmDelete",
      question: 'Type "DELETE MY PROFILE" to confirm',
      expectedAnswer: "DELETE MY PROFILE",
      placeholder: "Type DELETE MY PROFILE",
      hint: "This confirms you want to permanently delete your profile",
    },
  ];

  const handleInputChange = (field, value) => {
    setVerificationAnswers((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleTermsChange = (term, checked) => {
    setTermsAccepted((prev) => ({ ...prev, [term]: checked }));
  };

  const validateCurrentStep = () => {
    if (currentStep <= 3) {
      // Validation for verification questions
      const currentQuestion = verificationQuestions[currentStep - 1];
      const userAnswer = verificationAnswers[currentQuestion.id];
      const expectedAnswer = currentQuestion.expectedAnswer;

      if (!userAnswer.trim()) {
        setErrors({ [currentQuestion.id]: "This field is required" });
        return false;
      }

      // For full name and email, check exact match (case insensitive)
      if (currentQuestion.id === "fullName" || currentQuestion.id === "email") {
        if (
          userAnswer.toLowerCase().trim() !== expectedAnswer?.toLowerCase().trim()
        ) {
          setErrors({
            [currentQuestion.id]: "This does not match your profile information",
          });
          return false;
        }
      }

      // For confirmation text, check exact match (case sensitive)
      if (currentQuestion.id === "confirmDelete") {
        if (userAnswer.trim() !== expectedAnswer) {
          setErrors({
            [currentQuestion.id]: 'Please type exactly "DELETE MY PROFILE"',
          });
          return false;
        }
      }
    } else if (currentStep === 4) {
      // Validation for terms and conditions
      const allTermsAccepted = Object.values(termsAccepted).every(term => term);
      if (!allTermsAccepted) {
        setErrors({ terms: "You must accept all terms to proceed" });
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < 4) {
        setCurrentStep(currentStep + 1);
        setErrors({});
      } else {
        handleDeleteProfile();
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleDeleteProfile = async () => {
    try {
      const userId = profile?.id || currentUser?.id;
      if (!userId) {
        throw new Error("User ID not found");
      }

      const result = await softDeleteProfile(userId, "User requested profile deletion");
      
      if (result.success) {
        toast({
          title: "Profile Deletion Scheduled",
          description:
            "Your profile will be reviewed and deleted within 24-48 hours. You can cancel this action from your settings during this time.",
          variant: "destructive",
        });
        onClose();
      } else {
        throw new Error(result.error || "Failed to schedule deletion");
      }
    } catch (error) {
      console.error("Profile deletion error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to schedule profile deletion. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setCurrentStep(1);
      setVerificationAnswers({
        fullName: "",
        email: "",
        confirmDelete: "",
      });
      setTermsAccepted({
        dataRetention: false,
        accountRecovery: false,
        finalConfirmation: false,
      });
      setErrors({});
      onClose();
    }
  };

  const currentQuestion = verificationQuestions[currentStep - 1];
  const isLastStep = currentStep === 4;
  const totalSteps = 4;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center text-red-600">
            <UserX className="w-5 h-5 mr-2" />
            Delete Profile
          </DialogTitle>
          <DialogDescription>
            This action will schedule your profile for permanent deletion. Please verify your identity.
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
                    Your profile will be reviewed and permanently deleted within 24-48 hours. This action cannot be undone.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Progress Indicator */}
          <div className="flex justify-center space-x-2">
            {Array.from({ length: totalSteps }).map((_, index) => (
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

          {/* Current Step Content */}
          {currentStep <= 3 ? (
            // Verification Questions
            <div className="space-y-3">
              <div>
                <Label className="text-sm font-medium">
                  Step {currentStep} of {totalSteps}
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
          ) : (
            // Terms and Conditions Step
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">
                  Step {currentStep} of {totalSteps}
                </Label>
                <p className="text-gray-600 mt-1 text-sm">
                  Please review and accept the following terms:
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="dataRetention"
                    checked={termsAccepted.dataRetention}
                    onCheckedChange={(checked) => handleTermsChange("dataRetention", checked)}
                  />
                  <div className="text-sm">
                    <label htmlFor="dataRetention" className="font-medium cursor-pointer">
                      I understand data retention policy
                    </label>
                    <p className="text-gray-500 text-xs mt-1">
                      Some data may be retained for legal and compliance purposes for up to 7 years.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="accountRecovery"
                    checked={termsAccepted.accountRecovery}
                    onCheckedChange={(checked) => handleTermsChange("accountRecovery", checked)}
                  />
                  <div className="text-sm">
                    <label htmlFor="accountRecovery" className="font-medium cursor-pointer">
                      I understand account recovery limitations
                    </label>
                    <p className="text-gray-500 text-xs mt-1">
                      After 48 hours, account recovery will not be possible and deletion is permanent.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="finalConfirmation"
                    checked={termsAccepted.finalConfirmation}
                    onCheckedChange={(checked) => handleTermsChange("finalConfirmation", checked)}
                  />
                  <div className="text-sm">
                    <label htmlFor="finalConfirmation" className="font-medium cursor-pointer">
                      I confirm I want to delete my profile
                    </label>
                    <p className="text-gray-500 text-xs mt-1">
                      This action will permanently remove all my profile data and cannot be undone.
                    </p>
                  </div>
                </div>
              </div>

              {errors.terms && (
                <p className="text-xs text-red-600">{errors.terms}</p>
              )}
            </div>
          )}

          {/* Profile Info */}
          <Card className="bg-gray-50">
            <CardContent className="p-3">
              <h4 className="font-medium text-sm mb-1">Deleting Profile:</h4>
              <div className="text-sm">
                <span className="font-medium">{profile?.full_name}</span>
                <br />
                <span className="text-gray-600">{profile?.email}</span>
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
              disabled={isLoading}
            >
              {currentStep === 1 ? "Cancel" : "Previous"}
            </Button>

            <Button
              onClick={handleNext}
              variant={isLastStep ? "destructive" : "default"}
              size="sm"
              disabled={isLoading}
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
                      48-Hour Review Period
                    </h4>
                    <p className="text-xs text-yellow-700 mt-1">
                      Your profile will be reviewed and deleted within 24-48 hours. You can cancel this action from your settings during this time.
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