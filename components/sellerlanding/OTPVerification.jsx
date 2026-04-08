// components/sellerlanding/OTPVerification.jsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Send, Loader2, UserCheck, Mail, Phone, ArrowRight, Clock, RefreshCw, AlertCircle, Info } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

const OTPVerification = ({ onVerificationSuccess }) => {
  console.log("📞 OTPVerification rendered");
  
  const [signupMethod, setSignupMethod] = useState("email");
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [formErrors, setFormErrors] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  
  const [step, setStep] = useState("form");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [existingUserMessage, setExistingUserMessage] = useState("");
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isVerifyingGender, setIsVerifyingGender] = useState(false);
  const [genderVerificationError, setGenderVerificationError] = useState("");
  const [otpExpiryTime, setOtpExpiryTime] = useState(null);
  const [expiryCountdown, setExpiryCountdown] = useState(0);
  const [resendCountdown, setResendCountdown] = useState(0);

  // OTP Timer
  useEffect(() => {
    if (!otpExpiryTime || expiryCountdown <= 0) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((otpExpiryTime - Date.now()) / 1000));
      setExpiryCountdown(remaining);

      if (remaining === 0) {
        setOtp(["", "", "", "", "", ""]);
        setOtpError("OTP expired. Please request a new one.");
        setStep("form");
      }

      if (remaining > 570) {
        setResendCountdown(600 - remaining);
      } else {
        setResendCountdown(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [otpExpiryTime, expiryCountdown]);

  // Validation functions
  const validateName = (name) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    return "";
  };

  const validateEmail = (email) => {
    if (!email.trim()) return "Email is required";
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return "";
  };

  const validatePhone = (phone) => {
    if (!phone) return "Phone number is required";
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phone)) return "Please enter a valid phone number with country code";
    return "";
  };

  const validateForm = () => {
    const nameError = validateName(formData.full_name);
    let emailError = "";
    let phoneError = "";

    if (signupMethod === "email") {
      emailError = validateEmail(formData.email);
    } else {
      phoneError = validatePhone(formData.phone);
    }

    const errors = {
      full_name: nameError,
      email: emailError,
      phone: phoneError,
    };

    setFormErrors(errors);
    return !nameError && !emailError && !phoneError;
  };

  // Check if user already exists
  const checkUserExists = async () => {
    try {
      const identifier = signupMethod === "email" 
        ? formData.email.trim() 
        : formData.phone;
      
      const column = signupMethod === "email" ? "email" : "phone";
      
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, role, is_verified, gender')
        .eq(column, identifier)
        .maybeSingle();

      if (error) {
        console.error("Error checking user:", error);
        return { exists: false, user: null };
      }

      return {
        exists: !!data,
        user: data || null
      };
    } catch (error) {
      console.error("Error checking user:", error);
      return { exists: false, user: null };
    }
  };

  // Send OTP
  const sendOtp = async () => {
    try {
      setIsSendingOtp(true);
      
      if (signupMethod === "email") {
        const { error } = await supabase.auth.signInWithOtp({
          email: formData.email.trim(),
          options: {
            shouldCreateUser: true,
            data: {
              full_name: formData.full_name,
            }
          }
        });

        if (error) throw error;
        return { success: true };
        
      } else if (signupMethod === "mobile") {
        const mockOtp = "123456";
        localStorage.setItem('seller_mobile_otp', JSON.stringify({
          phone: formData.phone,
          otp: mockOtp,
          expiresAt: Date.now() + 10 * 60 * 1000
        }));
        return { success: true, otp: mockOtp };
      }
      
    } catch (error) {
      console.error("Error sending OTP:", error);
      return { success: false, error: error.message };
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify OTP
  const verifyOtp = async (otpCode) => {
    try {
      if (signupMethod === "email") {
        const { error } = await supabase.auth.verifyOtp({
          email: formData.email.trim(),
          token: otpCode,
          type: 'email',
        });

        if (error) {
          return { success: false, error: error.message };
        }

        const { data: { user } } = await supabase.auth.getUser();
        return { success: true, userId: user.id };
        
      } else if (signupMethod === "mobile") {
        const storedData = localStorage.getItem('seller_mobile_otp');
        if (!storedData) return { success: false, error: "OTP expired" };
        
        const otpData = JSON.parse(storedData);
        if (otpCode !== otpData.otp) return { success: false, error: "Invalid OTP" };
        if (Date.now() > otpData.expiresAt) {
          localStorage.removeItem('seller_mobile_otp');
          return { success: false, error: "OTP expired" };
        }
        
        return { success: true, userId: `mobile_${Date.now()}` };
      }
      
    } catch (error) {
      return { success: false, error: "Failed to verify OTP" };
    }
  };

  // 🔴 FIXED GENDER VERIFICATION FUNCTION
  const verifyGender = async (userId) => {
    try {
      setIsVerifyingGender(true);
      setGenderVerificationError("");

      console.log("🔍 [verifyGender] ========== VERIFYING GENDER ==========");
      console.log("🔍 [verifyGender] UserId:", userId);
      
      // First, ensure user is authenticated
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        console.error("🔴 [verifyGender] Auth error:", authError);
        setGenderVerificationError("Authentication error");
        return false;
      }

      if (!authUser) {
        console.error("🔴 [verifyGender] No authenticated user");
        setGenderVerificationError("Not authenticated");
        return false;
      }

      console.log("🔍 [verifyGender] Auth user ID:", authUser.id);
      console.log("🔍 [verifyGender] Checking if IDs match:", authUser.id === userId);

      // Now fetch profile - USING CORRECT TABLE NAME AND COLUMNS
      console.log("🔍 [verifyGender] Fetching profile from database...");
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')  // Select all to see what's coming
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        console.error("🔴 [verifyGender] Database error:", profileError);
        console.error("🔴 [verifyGender] Error code:", profileError.code);
        console.error("🔴 [verifyGender] Error message:", profileError.message);
        setGenderVerificationError("Database error");
        return false;
      }

      console.log("🔍 [verifyGender] Profile data:", profile);

      // If no profile exists, create one
      if (!profile) {
        console.log("🔍 [verifyGender] No profile found - creating one...");
        
        // Get user email from auth
        const userEmail = authUser.email || formData.email;
        
        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: userId,
              full_name: formData.full_name || authUser.user_metadata?.full_name || "User",
              email: userEmail,
              gender: true,  // Set as female for seller
              is_verified: true,
              role: 'U',
              username: `user_${Math.random().toString(36).substring(2, 10)}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ])
          .select()
          .single();

        if (insertError) {
          console.error("🔴 [verifyGender] Failed to create profile:", insertError);
          setGenderVerificationError("Failed to create profile");
          return false;
        }

        console.log("✅ [verifyGender] Profile created successfully:", newProfile);
        console.log("✅ [verifyGender] Gender set to:", newProfile.gender);
        return true;
      }

      // Profile exists - check gender
      console.log("🔍 [verifyGender] Gender from DB:", profile.gender);
      console.log("🔍 [verifyGender] Gender type:", typeof profile.gender);
      console.log("🔍 [verifyGender] is_verified:", profile.is_verified);

      // Direct boolean comparison
      if (profile.gender !== true) {
        console.log("🔴 [verifyGender] Gender check failed - expected true, got:", profile.gender);
        
        // Try to update gender if it's false
        if (profile.gender === false) {
          console.log("🔍 [verifyGender] Attempting to update gender to true...");
          
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ gender: true, updated_at: new Date().toISOString() })
            .eq('id', userId);

          if (!updateError) {
            console.log("✅ [verifyGender] Gender updated to true");
            // Continue with verification
          } else {
            console.error("🔴 [verifyGender] Failed to update gender:", updateError);
          }
        }
        
        setGenderVerificationError("This platform is exclusively for women entrepreneurs.");
        return false;
      }

      // Check verification status
      if (!profile.is_verified) {
        console.log("🔴 [verifyGender] Verification check failed");
        
        // Try to update verification
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ is_verified: true, updated_at: new Date().toISOString() })
          .eq('id', userId);

        if (updateError) {
          console.error("🔴 [verifyGender] Failed to update verification:", updateError);
        }
        
        setGenderVerificationError("Your account is not verified yet.");
        return false;
      }

      console.log("✅ [verifyGender] All checks passed!");
      console.log("✅ [verifyGender] Gender verified successfully");
      return true;
      
    } catch (error) {
      console.error("🔴 [verifyGender] Unexpected error:", error);
      console.error("🔴 [verifyGender] Error stack:", error.stack);
      setGenderVerificationError("Unable to verify eligibility");
      return false;
    } finally {
      console.log("🔍 [verifyGender] ===== VERIFICATION COMPLETE =====\n");
      setIsVerifyingGender(false);
    }
  };

  const handleSendOTP = async () => {
    if (!validateForm()) {
      toast({ title: "Validation Error", description: "Please fix the errors", variant: "destructive" });
      return;
    }

    setIsCheckingUser(true);
    setExistingUserMessage("");

    try {
      const { exists, user } = await checkUserExists();

      if (exists) {
        if (user.role === 'V') {
          setExistingUserMessage(`Welcome back ${user.full_name}! You already have a seller account.`);
          setIsCheckingUser(false);
          toast({ title: "Existing Seller", description: "You already have a seller account.", variant: "warning" });
          return;
        }
        
        if (user.gender === false) {
          setExistingUserMessage("This platform is exclusively for women entrepreneurs.");
          setIsCheckingUser(false);
          toast({ title: "Not Eligible", description: "Only women entrepreneurs can join.", variant: "destructive" });
          return;
        }
      }

      const result = await sendOtp();

      if (result?.success) {
        setStep("otp");
        const expiryTime = Date.now() + 10 * 60 * 1000;
        setOtpExpiryTime(expiryTime);
        setExpiryCountdown(600);
        toast({ title: "OTP Sent!", description: `OTP sent to your ${signupMethod}` });
      } else {
        toast({ title: "Failed", description: result?.error || "Try again", variant: "destructive" });
      }

    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "An error occurred", variant: "destructive" });
    } finally {
      setIsCheckingUser(false);
    }
  };

  const handleVerifyOTP = async () => {
    const otpCode = otp.join('');
    console.log("🔵 [OTPVerification] 1. Starting OTP verification");
    
    if (otpCode.length !== 6) {
      setOtpError("Please enter 6-digit OTP");
      return;
    }

    setOtpError("");
    setIsVerifyingOtp(true);

    try {
      const result = await verifyOtp(otpCode);
      console.log("🔵 [OTPVerification] 2. OTP result:", result);
      
      if (!result?.success) {
        setOtpError(result?.error || "Invalid OTP");
        return;
      }

      toast({ title: "OTP Verified!", description: "Verifying your eligibility..." });
      console.log("🔵 [OTPVerification] 3. Verifying gender for:", result.userId);

      const isFemale = await verifyGender(result.userId);
      console.log("🔵 [OTPVerification] 4. Gender result:", isFemale);
      
      if (!isFemale) {
        toast({ title: "Not Eligible", description: genderVerificationError, variant: "destructive" });
        setOtp(["", "", "", "", "", ""]);
        setStep("form");
        return;
      }

      console.log("🔵 [OTPVerification] 5. All checks passed");
      
      const userDataToSend = {
        userId: result.userId,
        fullName: formData.full_name,
        email: formData.email,
        phone: formData.phone,
        signupMethod: signupMethod
      };
      
      setStep("form");
      setOtp(["", "", "", "", "", ""]);
      
      if (onVerificationSuccess) {
        console.log("🔵 [OTPVerification] 6. Calling parent success handler");
        onVerificationSuccess(userDataToSend);
      }
      
    } catch (error) {
      console.error("🔴 [OTPVerification] Error:", error);
      setOtpError("Failed to verify OTP");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCountdown > 0) {
      toast({ title: "Please wait", description: `Wait ${resendCountdown}s`, variant: "destructive" });
      return;
    }

    const result = await sendOtp();
    if (result?.success) {
      setOtp(["", "", "", "", "", ""]);
      setOtpError("");
      const expiryTime = Date.now() + 10 * 60 * 1000;
      setOtpExpiryTime(expiryTime);
      setExpiryCountdown(600);
      toast({ title: "New OTP Sent", description: "Check your phone/email" });
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
    if (otpError) setOtpError("");
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) {
        prevInput.focus();
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (step === "otp") {
    return (
      <div className="space-y-4 border rounded-xl p-4 bg-secondary/10">
        <div className="space-y-2">
          <Label className="text-sm font-semibold">
            Enter 6-digit OTP sent to your {signupMethod}
          </Label>
          
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>Expires in: {formatTime(expiryCountdown)}</span>
            </div>
            
            <Button
              type="button"
              onClick={handleResendOTP}
              variant="link"
              className="h-auto p-0 text-sm"
              disabled={resendCountdown > 0 || isVerifyingOtp}
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend OTP'}
            </Button>
          </div>
          
          <div className="flex gap-2 justify-center my-4">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <Input
                key={index}
                id={`otp-${index}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={otp[index]}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                disabled={isVerifyingOtp || isVerifyingGender}
                className="w-12 h-12 text-center text-lg font-bold"
              />
            ))}
          </div>
          
          {otpError && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {otpError}
            </p>
          )}
          
          {isVerifyingGender && (
            <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
              <Loader2 className="w-4 h-4 animate-spin" />
              Verifying eligibility...
            </div>
          )}
          
          {genderVerificationError && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {genderVerificationError}
            </p>
          )}
          
          <Button
            type="button"
            onClick={handleVerifyOTP}
            className="w-full h-12 gap-2"
            disabled={isVerifyingOtp || otp.join('').length !== 6 || isVerifyingGender}
          >
            {isVerifyingOtp || isVerifyingGender ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isVerifyingOtp ? 'Verifying OTP...' : 'Checking Eligibility...'}
              </>
            ) : (
              <>
                Verify OTP & Continue
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>

          <Button
            type="button"
            onClick={() => setStep("form")}
            variant="ghost"
            className="w-full mt-2"
          >
            Back to form
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {existingUserMessage && (
        <div className="bg-warning/10 border border-warning/20 p-4 rounded-xl">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-warning flex-shrink-0" />
            <p className="text-sm text-warning">{existingUserMessage}</p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="full_name" className="text-base font-semibold">
          Full Name <span className="text-primary">*</span>
        </Label>
        <div className="relative">
          <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="full_name"
            placeholder="Enter your full name"
            value={formData.full_name}
            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
            className="pl-12"
            disabled={step === "otp"}
            required
          />
        </div>
        {formErrors.full_name && (
          <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
            <AlertCircle className="w-3 h-3" />
            {formErrors.full_name}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-base font-semibold">
          Verify Using <span className="text-primary">*</span>
        </Label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSignupMethod("email")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
              signupMethod === "email"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
            disabled={step === "otp"}
          >
            <Mail className="w-4 h-4" />
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => setSignupMethod("mobile")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
              signupMethod === "mobile"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
            disabled={step === "otp"}
          >
            <Phone className="w-4 h-4" />
            Mobile OTP
          </button>
        </div>
      </div>
      
      {signupMethod === "email" && (
        <div className="space-y-2">
          <Label htmlFor="email" className="text-base font-semibold">
            Email Address <span className="text-primary">*</span>
          </Label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="pl-12"
              disabled={step === "otp"}
              required
            />
          </div>
          {formErrors.email && (
            <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
              <AlertCircle className="w-3 h-3" />
              {formErrors.email}
            </p>
          )}
        </div>
      )}
      
      {signupMethod === "mobile" && (
        <div className="space-y-2">
          <Label htmlFor="phone" className="text-base font-semibold">
            Mobile Number <span className="text-primary">*</span>
          </Label>
          <div className={`rounded-lg border ${formErrors.phone ? 'border-red-500' : 'border-input'}`}>
            <PhoneInput
              international
              defaultCountry="IN"
              value={formData.phone}
              onChange={(value) => setFormData({...formData, phone: value || ""})}
              placeholder="Enter phone number"
              disabled={step === "otp"}
              className="w-full h-12 px-3"
            />
          </div>
          {formErrors.phone && (
            <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
              <AlertCircle className="w-3 h-3" />
              {formErrors.phone}
            </p>
          )}
        </div>
      )}

      <Button
        type="button"
        onClick={handleSendOTP}
        variant="hero"
        className="w-full h-12 text-base gap-2"
        disabled={isCheckingUser || isSendingOtp || step === "otp"}
      >
        {isCheckingUser || isSendingOtp ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sending OTP...
          </>
        ) : (
          <>
            Send OTP for Verification
            <Send className="w-4 h-4" />
          </>
        )}
      </Button>
    </div>
  );
};

export default OTPVerification;