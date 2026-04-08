"use client";

import { useState, useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * OTP Verification Dialog Component
 * Handles both phone and email OTP verification
 * 
 * @param {Object} props
 * @param {boolean} props.open - Dialog open state
 * @param {function} props.onOpenChange - Dialog state change handler
 * @param {'phone'|'email'} props.type - OTP type (phone or email)
 * @param {string} props.value - Phone number or email to verify
 * @param {function} props.onSuccess - Success callback
 * @param {function} props.onSendOTP - Send OTP callback
 */
export default function OTPVerificationDialog({
  open,
  onOpenChange,
  type = "phone",
  value,
  onSuccess,
  onSendOTP,
}) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(5);

  const inputRefs = useRef([]);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setOtp(["", "", "", "", "", ""]);
      setError("");
      setSuccess(false);
      setTimeLeft(60);
      setCanResend(false);
      setAttemptsLeft(5);
      
      // Auto-send OTP when dialog opens
      handleSendOTP();
    }
  }, [open]);

  // Countdown timer
  useEffect(() => {
    if (!open || canResend) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open, canResend]);

  // Focus first input on mount
  useEffect(() => {
    if (open && inputRefs.current[0]) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [open]);

  const handleSendOTP = async () => {
    setIsSending(true);
    setError("");

    try {
      await onSendOTP();
      setTimeLeft(60);
      setCanResend(false);
    } catch (err) {
      setError(err.message || "Failed to send OTP");
    } finally {
      setIsSending(false);
    }
  };

  const handleOtpChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError("");

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all 6 digits are entered
    if (newOtp.every((digit) => digit !== "") && !isVerifying) {
      handleVerify(newOtp.join(""));
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    // Handle paste
    if (e.key === "v" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigator.clipboard.readText().then((text) => {
        const digits = text.replace(/\D/g, "").slice(0, 6).split("");
        const newOtp = [...otp];
        digits.forEach((digit, i) => {
          if (i < 6) newOtp[i] = digit;
        });
        setOtp(newOtp);
        
        // Auto-verify if all digits are filled
        if (newOtp.every((digit) => digit !== "")) {
          handleVerify(newOtp.join(""));
        }
      });
    }
  };

  const handleVerify = async (otpCode = otp.join("")) => {
    if (otpCode.length !== 6) {
      setError("Please enter all 6 digits");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      const endpoint =
        type === "phone"
          ? "/api/otp/verify-phone"
          : "/api/otp/verify-email";

      const body =
        type === "phone"
          ? { phoneNumber: value, otpCode }
          : { email: value, otpCode };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.attemptsLeft !== undefined) {
          setAttemptsLeft(data.attemptsLeft);
        }
        throw new Error(data.error || "Verification failed");
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onOpenChange(false);
      }, 1500);
    } catch (err) {
      setError(err.message || "Verification failed");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const displayValue = type === "phone" 
    ? value?.replace(/(\+\d{1,3})(\d{5})(\d+)/, "$1 ****$3")
    : value?.replace(/(.{2})(.*)(@.*)/, "$1***$3");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand/10">
            <ShieldCheck className="h-6 w-6 text-brand" />
          </div>
          <DialogTitle className="text-center">
            Verify Your {type === "phone" ? "Phone Number" : "Email"}
          </DialogTitle>
          <DialogDescription className="text-center">
            We've sent a 6-digit code to
            <br />
            <span className="font-medium text-gray-900">{displayValue}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* OTP Input */}
          <div className="flex justify-center gap-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className={`h-12 w-12 text-center text-lg font-semibold border-2 rounded-lg transition-colors ${
                  error
                    ? "border-red-500 focus:border-red-500"
                    : success
                    ? "border-green-500 focus:border-green-500"
                    : "border-gray-300 focus:border-brand"
                } focus:outline-none focus:ring-2 focus:ring-brand/20`}
                disabled={isVerifying || success}
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>
                {error}
                {attemptsLeft > 0 && attemptsLeft < 5 && (
                  <span className="ml-1 text-red-500 font-medium">
                    ({attemptsLeft} {attemptsLeft === 1 ? "attempt" : "attempts"} left)
                  </span>
                )}
              </span>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-lg">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>Verification successful!</span>
            </div>
          )}

          {/* Verify Button */}
          <button
            onClick={() => handleVerify()}
            disabled={
              otp.some((digit) => !digit) || isVerifying || success
            }
            className="w-full py-3 bg-brand text-white rounded-lg font-medium hover:bg-brand-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : success ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Verified!
              </>
            ) : (
              "Verify Code"
            )}
          </button>

          {/* Resend OTP */}
          <div className="text-center text-sm">
            {canResend ? (
              <button
                onClick={handleSendOTP}
                disabled={isSending}
                className="text-brand hover:underline font-medium disabled:text-gray-400"
              >
                {isSending ? "Sending..." : "Resend Code"}
              </button>
            ) : (
              <span className="text-gray-500">
                Resend code in{" "}
                <span className="font-medium text-gray-700">{timeLeft}s</span>
              </span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
