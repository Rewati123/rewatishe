"use client";

import { useState } from "react";
import { Truck, MapPin, AlertCircle } from "lucide-react";
import EmailInput from "@/components/ui/email-input";
import PhoneNumberInput from "@/components/ui/PhoneNumberInput";
import AddressManager from "@/components/address/AddressManager";
import OTPVerificationDialog from "@/components/verification/OTPVerificationDialog";
import { useToast } from "@/hooks/use-toast";

export default function ShippingStep({
  formData,
  validationErrors,
  touchedFields,
  selectedAddressId,
  showAddressManager,
  addresses,
  onInputChange,
  onInputBlur,
  onAddressSelect,
  onAddressManagerToggle,
  onContinue,
  hasVerifiedPhone = false,
  hasVerifiedEmail = false,
  verifiedPhoneValue = "",
  verifiedEmailValue = "",
  onPhoneVerified,
  onEmailVerified,
}) {
  const { toast } = useToast();
  const [showPhoneOTPDialog, setShowPhoneOTPDialog] = useState(false);
  const [showEmailOTPDialog, setShowEmailOTPDialog] = useState(false);

  // Handle sending phone OTP
  const handleSendPhoneOTP = async () => {
    try {
      const response = await fetch("/api/otp/send-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: formData.phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP");
      }

      toast({
        title: "OTP Sent",
        description: "Verification code sent to your phone",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Handle sending email OTP
  const handleSendEmailOTP = async () => {
    try {
      const response = await fetch("/api/otp/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP");
      }

      toast({
        title: "OTP Sent",
        description: "Verification code sent to your email",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Handle phone verification success
  const handlePhoneVerificationSuccess = () => {
    toast({
      title: "Success",
      description: "Phone number verified successfully",
    });
    onPhoneVerified?.();
  };

  // Handle email verification success
  const handleEmailVerificationSuccess = () => {
    toast({
      title: "Success",
      description: "Email verified successfully",
    });
    onEmailVerified?.();
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <Truck className="w-5 h-5" />
        Shipping Information
      </h2>

      {/* User Contact Information */}
      <div className="mb-6 p-4">
        <h3 className="font-medium mb-4">Contact Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => onInputChange("fullName", e.target.value)}
              onBlur={() => onInputBlur("fullName")}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent ${
                validationErrors.fullName && touchedFields.fullName
                  ? "border-red-500"
                  : "border-gray-300"
              }`}
              placeholder="Full Name *"
            />
            {validationErrors.fullName && touchedFields.fullName && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {validationErrors.fullName}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <EmailInput
              value={formData.email}
              onChange={(value) => onInputChange("email", value)}
              onBlur={() => onInputBlur("email")}
              checkAuth={true}
              showVerifyButton={true}
              verifiedValue={hasVerifiedEmail ? verifiedEmailValue : ""} // Only show verified if current value matches verified
              onVerifyClick={() => setShowEmailOTPDialog(true)}
              placeholder="Email *"
              error={
                validationErrors.email && touchedFields.email
                  ? validationErrors.email
                  : ""
              }
              className={`py-2 ${
                validationErrors.email && touchedFields.email
                  ? "border-red-500"
                  : ""
              }`}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number *
            </label>
            <PhoneNumberInput
              value={formData.phone}
              onChange={(val) => onInputChange("phone", val)}
              onBlur={() => onInputBlur("phone")}
              checkAuth={true}
              showVerifyButton={true}
              verifiedValue={hasVerifiedPhone ? verifiedPhoneValue : ""} // Only show verified if current value matches verified
              onVerifyClick={() => setShowPhoneOTPDialog(true)}
              defaultCountry="in"
              placeholder="+91 98765 43210 *"
              error={
                validationErrors.phone && touchedFields.phone
                  ? validationErrors.phone
                  : ""
              }
              className={
                validationErrors.phone && touchedFields.phone
                  ? "border-red-500"
                  : ""
              }
            />
          </div>
        </div>
      </div>

      {/* Shipping Address Selection */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium">Shipping Address *</h3>
          <button
            onClick={onAddressManagerToggle}
            className="text-brand text-sm hover:underline"
          >
            {showAddressManager
              ? "Hide Address Manager"
              : addresses.length > 0
              ? "Manage Addresses"
              : "Add Address"}
          </button>
        </div>

        {showAddressManager ? (
          <div className="border border-gray-200 rounded-lg p-4 bg-white">
            <AddressManager />
          </div>
        ) : (
          <>
            {addresses.length === 0 ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No saved addresses
                </h3>
                <p className="text-gray-600 mb-4">
                  Add your shipping address to continue
                </p>
                <button
                  onClick={onAddressManagerToggle}
                  className="px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand-600"
                >
                  Add Address
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {addresses.map((address) => (
                  <div
                    key={address.id}
                    onClick={() => onAddressSelect(address.id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedAddressId === address.id
                        ? "border-brand bg-brand/5"
                        : "border-gray-200 hover:border-brand/50"
                    } ${
                      validationErrors.address && !selectedAddressId
                        ? "border-red-200 bg-red-50"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <MapPin className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">
                            {address.address_label || address.address_type}
                          </span>
                          {address.is_default && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">
                          {address.address_line_1}
                          {address.address_line_2 &&
                            `, ${address.address_line_2}`}
                        </p>
                        <p className="text-sm text-gray-600">
                          {address.city}, {address.state} {address.postal_code}
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedAddressId === address.id
                            ? "border-brand bg-brand"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedAddressId === address.id && (
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {validationErrors.address && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {validationErrors.address}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={onContinue}
          className="px-6 py-2 bg-brand text-white rounded-lg font-medium hover:bg-brand-600 transition-colors"
        >
          Continue to Payment
        </button>
      </div>

      {/* Phone OTP Verification Dialog */}
      <OTPVerificationDialog
        open={showPhoneOTPDialog}
        onOpenChange={setShowPhoneOTPDialog}
        type="phone"
        value={formData.phone}
        onSendOTP={handleSendPhoneOTP}
        onSuccess={handlePhoneVerificationSuccess}
      />

      {/* Email OTP Verification Dialog */}
      <OTPVerificationDialog
        open={showEmailOTPDialog}
        onOpenChange={setShowEmailOTPDialog}
        type="email"
        value={formData.email}
        onSendOTP={handleSendEmailOTP}
        onSuccess={handleEmailVerificationSuccess}
      />
    </div>
  );
}
