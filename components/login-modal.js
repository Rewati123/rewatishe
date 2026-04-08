"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Users, Sparkles } from "lucide-react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/useMediaQuery";

import useAuthStore from "@/stores/authStore";
import GenderVerificationModal from "./gender-verification-modal";
import EmailInput from "./ui/email-input";

function sanitizeRedirectPath(target) {
  if (!target || typeof target !== "string") return null;

  const trimmedTarget = target.trim();
  if (!trimmedTarget) return null;

  if (trimmedTarget.startsWith("/") && !trimmedTarget.startsWith("//")) {
    return trimmedTarget;
  }

  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(trimmedTarget, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export default function LoginModal({
  isOpen,
  onClose,
  redirectUrl: explicitRedirectUrl = null,
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("email");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [showGenderVerification, setShowGenderVerification] = useState(false);
  const [shouldCloseModal, setShouldCloseModal] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [expiryCountdown, setExpiryCountdown] = useState(0);

  const {
    isLoading,
    otp,
    sendEmailOtp,
    sendPhoneOtp,
    verifyOtp,
    resetOtpState,
    resendOtp,
    isAuthenticated,
    user,
    profile,
    loadProfile,
    isOtpExpired,
    getRemainingOtpTime,
    redirectUrl: storeRedirectUrl,
    setRedirectUrl,
  } = useAuthStore();

  const isOtpSent = otp?.isSent || false;
  const isDevelopment = process.env.NODE_ENV === "development";
  const isMobile = useIsMobile();

  const getPostLoginRedirectPath = () => {
    const currentPath =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}${window.location.hash}`
        : null;

    return (
      sanitizeRedirectPath(explicitRedirectUrl) ||
      sanitizeRedirectPath(storeRedirectUrl) ||
      sanitizeRedirectPath(currentPath)
    );
  };

  // Handle body scroll
  useEffect(() => {
    if (typeof document === "undefined") return;

    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      resetOtpState();
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, resetOtpState]);

  // Handle modal close
  useEffect(() => {
    if (shouldCloseModal) {
      onClose();
      setShouldCloseModal(false);
    }
  }, [shouldCloseModal, onClose]);

  // Handle OTP expiration and countdown
  useEffect(() => {
    if (!isOtpSent) return;

    const interval = setInterval(() => {
      const remaining = getRemainingOtpTime();
      setExpiryCountdown(remaining);

      // Auto-reset verification code when expired
      if (remaining === 0) {
        setVerificationCode("");
        setVerificationError("OTP expired. Please request a new one.");
      }

      // Update resend countdown (30 seconds)
      if (remaining > 570) {
        // 10 min - 30 sec = 570 sec
        setResendCountdown(600 - remaining); // Count up to 30
      } else {
        setResendCountdown(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOtpSent, getRemainingOtpTime]);

  // Handle authentication success
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const checkProfile = async () => {
      try {
        // Load profile if not already loaded
        if (!profile) {
          await loadProfile(user.id);
          return;
        }

        // Check verification status
        if (!profile.is_verified) {
          setShouldCloseModal(true);
          setShowGenderVerification(true);
        } else {
          // Successfully authenticated and verified
          handleSuccessfulLogin();
        }
      } catch (err) {
        console.error("Profile check error:", err);
        // Close modal even on error to prevent blocking
        setShouldCloseModal(true);
      }
    };

    checkProfile();
  }, [isAuthenticated, user, profile, loadProfile]);

  const handleSuccessfulLogin = () => {
    const postLoginRedirectPath = getPostLoginRedirectPath();

    setShouldCloseModal(true);
    setRedirectUrl(null);
    resetOtpState();
    setEmail("");
    setPhoneNumber("");
    setVerificationCode("");
    setEmailError("");
    setPhoneError("");
    setVerificationError("");

    if (postLoginRedirectPath) {
      router.push(postLoginRedirectPath);
    }
  };

  const handleGenderVerificationComplete = async () => {
    await loadProfile(user.id);
    setShowGenderVerification(false);
    handleSuccessfulLogin();
  };

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleEmailSubmit = async () => {
    if (!email) {
      setEmailError("Email is required");
      return;
    }
    if (!validateEmail(email)) {
      setEmailError("Enter valid email");
      return;
    }

    setEmailError("");
    const result = await sendEmailOtp(email);

    if (!result.success) {
      setEmailError(result.error);
    }
  };

  const handlePhoneSubmit = async () => {
    if (!phoneNumber || !/^\+[1-9]\d{6,14}$/.test(phoneNumber.trim())) {
      setPhoneError("Enter valid phone number with country code");
      return;
    }

    setPhoneError("");
    const result = await sendPhoneOtp(phoneNumber.trim());

    if (!result.success) {
      if (result.error.includes("SMS")) {
        setPhoneError("SMS not configured. Please use email instead.");
      } else {
        setPhoneError(result.error);
      }
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setVerificationError("Enter 6-digit code");
      return;
    }

    setVerificationError("");
    const result = await verifyOtp(verificationCode);

    if (!result.success) {
      setVerificationError(result.error || "Invalid code");
    }
  };

  const handleResendOtp = async () => {
    const result = await resendOtp();

    if (!result.success) {
      if (activeTab === "email") {
        setEmailError(result.error);
      } else {
        setPhoneError(result.error);
      }
    } else {
      setVerificationCode("");
      setVerificationError("");
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { signInWithProvider } = useAuthStore.getState();
      const postLoginRedirectPath = getPostLoginRedirectPath();
      const result = await signInWithProvider("google", {
        redirectPath: postLoginRedirectPath,
      });

      if (!result.success) {
        setEmailError(result.error || "Google login failed");
      }
    } catch (err) {
      setEmailError(err?.message || "Google login failed");
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 ${
          isMobile ? "p-0" : "p-4"
        }`}
      >
        <div
          className={`relative ${
            isMobile
              ? "w-full h-full rounded-none"
              : "w-[480px] h-auto rounded-xl"
          } shadow-lg overflow-hidden bg-white dark:bg-gray-900`}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-50 h-8 w-8 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header */}
          <div
            className={`bg-gradient-to-br from-[#D21361] via-[#B8114E] to-[#9E0F42] ${
              isMobile ? "p-6" : "p-8"
            } text-center`}
          >
            <h2
              className={`${
                isMobile ? "text-2xl" : "text-3xl"
              } font-bold text-white mb-3`}
            >
              Welcome to SHEconomy
            </h2>
            <p
              className={`text-blue-100 ${
                isMobile ? "text-xs" : "text-sm"
              } max-w-sm mx-auto`}
            >
              Sign in or create your account to join thousands of women
              entrepreneurs
            </p>

            <div className="flex items-center justify-center gap-6 mt-6 text-blue-100 text-xs">
              <div className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>10K+ Members</span>
              </div>
              <div className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Free to Join</span>
              </div>
            </div>
          </div>

          {/* Body */}
          <div
            className={`${isMobile ? "p-4" : "p-6"} ${
              isMobile ? "max-w-full" : "max-w-md"
            } mx-auto ${isMobile ? "overflow-y-auto" : ""}`}
            style={isMobile ? { maxHeight: "calc(90vh - 200px)" } : {}}
          >
            {!isOtpSent ? (
              <>
                {/* Tabs */}
                <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
                  <button
                    onClick={() => setActiveTab("email")}
                    className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === "email"
                        ? "bg-white text-brand shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Email
                  </button>
                  <button
                    onClick={() => setActiveTab("phone")}
                    className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === "phone"
                        ? "bg-white text-brand shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Phone
                  </button>
                </div>

                {/* Email Input */}
                {activeTab === "email" && (
                  <div className="mb-6">
                    <label className="block text-sm font-medium mb-2">
                      Email address
                    </label>
                    <EmailInput
                      value={email}
                      onChange={(value) => {
                        setEmail(value);
                        setEmailError("");
                      }}
                      placeholder="Enter your email"
                      error={emailError}
                      className="py-3"
                    />
                  </div>
                )}

                {/* Phone Input */}
                {activeTab === "phone" && (
                  <div className="mb-6">
                    <label className="block text-sm font-medium mb-2">
                      Phone number
                    </label>
                    <PhoneInput
                      country={"in"}
                      value={phoneNumber ? phoneNumber.replace(/^\+/, "") : ""}
                      onChange={(p) => {
                        const withPlus = p ? `+${p.replace(/^\+/, "")}` : "";
                        setPhoneNumber(withPlus);
                        setPhoneError("");
                      }}
                      inputStyle={{
                        width: "100%",
                        height: "48px",
                        borderRadius: "0.5rem",
                      }}
                    />
                    {phoneError && (
                      <p className="text-red-500 text-sm mt-1">{phoneError}</p>
                    )}
                  </div>
                )}

                {/* Send OTP Button */}
                <Button
                  onClick={
                    activeTab === "email"
                      ? handleEmailSubmit
                      : handlePhoneSubmit
                  }
                  disabled={isLoading}
                  className="w-full bg-brand text-white py-3 rounded-lg hover:bg-brand/90 transition-colors"
                >
                  {isLoading ? "Sending..." : "Send Verification Code"}
                </Button>

                {/* Google OAuth - Development Only */}
                {isDevelopment && (
                  <>
                    <div className="my-6 flex items-center justify-center">
                      <Separator className="flex-1" />
                      <span className="mx-3 text-xs text-gray-400 uppercase">
                        or
                      </span>
                      <Separator className="flex-1" />
                    </div>

                    <Button
                      onClick={handleGoogleLogin}
                      disabled={isLoading}
                      variant="outline"
                      className="w-full flex items-center justify-center gap-3 py-3 rounded-lg relative hover:bg-gray-50 transition-colors"
                    >
                      <img
                        src="/icons/google-icon-logo.svg"
                        alt="Google"
                        className="w-5 h-5"
                      />
                      <span className="text-sm font-medium">
                        Continue with Google
                      </span>
                      <Badge className="absolute -top-2 -right-2 bg-green-50 text-green-800 border-green-200 text-xs py-0 px-1">
                        Dev Mode
                      </Badge>
                    </Button>
                  </>
                )}
              </>
            ) : (
              <>
                {/* Verification Step */}
                <h3 className="text-lg font-medium mb-2">
                  Enter Verification Code
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  We've sent a 6-digit code to{" "}
                  <span className="font-medium text-gray-900">
                    {activeTab === "email" ? email : phoneNumber}
                  </span>
                </p>

                {/* Expiry Timer */}
                {expiryCountdown > 0 && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-blue-700">
                        Code expires in:
                      </span>
                      <span className="font-mono font-semibold text-blue-800">
                        {formatTime(expiryCountdown)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Expired Warning */}
                {isOtpExpired() && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-700">
                      Your verification code has expired. Please request a new
                      one.
                    </p>
                  </div>
                )}

                {/* OTP Input */}
                <input
                  type="text"
                  inputMode="numeric"
                  value={verificationCode}
                  onChange={(e) =>
                    setVerificationCode(
                      e.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  className={`w-full px-4 py-3 border rounded-lg text-center tracking-widest text-lg font-semibold mb-4 ${
                    isOtpExpired()
                      ? "border-red-300 bg-red-50 cursor-not-allowed"
                      : "border-gray-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  }`}
                  maxLength={6}
                  placeholder="000000"
                  disabled={isOtpExpired()}
                />

                {verificationError && (
                  <p className="text-red-500 text-sm mb-4">
                    {verificationError}
                  </p>
                )}

                {/* Verify Button */}
                <Button
                  onClick={handleVerifyCode}
                  disabled={
                    isOtpExpired() ||
                    !verificationCode ||
                    verificationCode.length < 6 ||
                    isLoading
                  }
                  className="w-full bg-brand text-white py-3 rounded-lg mb-3 hover:bg-brand/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Verifying..." : "Verify Code"}
                </Button>

                {/* Resend OTP */}
                <div className="text-center">
                  {resendCountdown < 30 ? (
                    <button
                      onClick={handleResendOtp}
                      disabled={isLoading}
                      className="text-brand hover:text-brand/80 text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      {isLoading ? "Sending..." : "Resend Code"}
                    </button>
                  ) : (
                    <p className="text-sm text-gray-500">
                      Resend available in{" "}
                      <span className="font-mono font-semibold">
                        {30 - resendCountdown}s
                      </span>
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div
            className={`${
              isMobile ? "px-4 py-3" : "px-6 py-4"
            } bg-gray-50 border-t text-center text-xs text-gray-500`}
          >
            By continuing, you agree to our{" "}
            <span className="text-brand font-medium cursor-pointer hover:underline">
              Terms
            </span>{" "}
            and{" "}
            <span className="text-brand font-medium cursor-pointer hover:underline">
              Privacy Policy
            </span>
            .
          </div>
        </div>
      </div>

      {/* Gender Verification Modal */}
      {showGenderVerification && (
        <GenderVerificationModal
          isOpen={showGenderVerification}
          onClose={() => setShowGenderVerification(false)}
          onComplete={handleGenderVerificationComplete}
        />
      )}
    </>
  );
}
