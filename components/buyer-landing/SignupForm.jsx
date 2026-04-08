"use client"
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, User, ArrowRight, Check, Gift, Star, Shield, ExternalLink, Clock, RefreshCw, AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import useAuthStore from "@/stores/authStore";
import { useSearchParams } from "next/navigation";

const SignupForm = () => {
  const searchParams = useSearchParams();
  
  // UTM Parameters - Get from URL
  const [utmParams, setUtmParams] = useState({
    utm_source: searchParams?.get('utm_source') || searchParams?.get('source') || null,
    utm_medium: searchParams?.get('utm_medium') || searchParams?.get('medium') || null,
    utm_campaign: searchParams?.get('utm_campaign') || searchParams?.get('campaign') || null,
    utm_term: searchParams?.get('utm_term') || null,
    utm_content: searchParams?.get('utm_content') || null,
  });

  const [signupMethod, setSignupMethod] = useState("email");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [formErrors, setFormErrors] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [existingUserMessage, setExistingUserMessage] = useState("");
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  
  // Success modal
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [supabase, setSupabase] = useState(null);
  
  // Track if profile was created
  const [profileCreated, setProfileCreated] = useState(false);
  
  // Auth store hooks
  const {
    isLoading,
    otp: otpState,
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
  } = useAuthStore();
  
  const isOtpSent = otpState?.isSent || false;
  const [expiryCountdown, setExpiryCountdown] = useState(0);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Log UTM params on mount
  useEffect(() => {
    console.log("📊 Signup - UTM Parameters captured:", {
      utm_source: utmParams.utm_source || "direct",
      utm_medium: utmParams.utm_medium || "none",
      utm_campaign: utmParams.utm_campaign || "none",
      timestamp: new Date().toISOString()
    });
  }, [utmParams]);

  // Load Supabase
  useEffect(() => {
    const initSupabase = async () => {
      try {
        const { supabase } = await import("@/lib/supabase");
        setSupabase(() => supabase);
      } catch (error) {
        console.error("Failed to load Supabase:", error);
        toast.error("Failed to initialize signup. Please refresh the page.");
      }
    };
    initSupabase();
  }, []);

  // Timer for OTP expiration
  useEffect(() => {
    if (!isOtpSent) return;

    const interval = setInterval(() => {
      const remaining = getRemainingOtpTime();
      setExpiryCountdown(remaining);

      if (remaining === 0) {
        setOtp(["", "", "", "", "", ""]);
        setOtpError("OTP expired. Please request a new one.");
      }

      if (remaining > 570) {
        setResendCountdown(600 - remaining);
      } else {
        setResendCountdown(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOtpSent, getRemainingOtpTime]);

 
  useEffect(() => {
    if (!isAuthenticated || !user || profileCreated) return;

    const handleSignupSuccess = async () => {
      try {
   
        const result = await createOrUpdateProfile();
        
        if (result.success) {
          // Load updated profile
          await loadProfile();
          setProfileCreated(true);
          
          // ✅ Just log conversion to console, no database insert
          console.log("📈 Signup Conversion Tracked:", {
            source: utmParams.utm_source || "direct",
            medium: utmParams.utm_medium || "none",
            campaign: utmParams.utm_campaign || "none",
            userId: user.id,
            signupMethod: signupMethod,
            timestamp: new Date().toISOString()
          });
          
          // Show success modal
          setSuccessMessage(signupMethod === "email" 
            ? `Welcome ${formData.name}! Account created successfully! Please check your email to verify your account.`
            : `Welcome ${formData.name}! Account created successfully!`
          );
          setShowSuccessModal(true);
          resetOtpState();
        } else {
          toast.error("Failed to save profile information");
          console.error("Profile creation failed:", result.error);
        }
        
      } catch (err) {
        console.error("Profile creation error:", err);
        // Still show success modal with basic message
        setSuccessMessage(`Welcome ${formData.name}! Account created successfully!`);
        setShowSuccessModal(true);
        resetOtpState();
      }
    };

    handleSignupSuccess();
  }, [isAuthenticated, user, profileCreated]);

  // Create or update profile with name and UTM - FIXED VERSION
  const createOrUpdateProfile = async () => {
    if (!supabase || !user) {
      return { success: false, error: "Supabase or user not available" };
    }

    try {
      const userEmail = signupMethod === "email" ? formData.email.trim() : null;
      const userPhone = signupMethod === "mobile" ? formData.phone : null;

      // Check if profile already exists
      const { data: existingProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, utm_source, utm_medium, utm_campaign')
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error("Error fetching profile:", fetchError);
        return { success: false, error: fetchError.message };
      }

      // Generate username from name
      const username = await generateUsername(formData.name.trim());

      // Profile data with UTM fields - DIRECT SAVE TO PROFILES TABLE
      const profileData = {
        id: user.id,
        full_name: formData.name.trim(),
        username: username,
        email: userEmail,
        phone: userPhone,
        email_verified: signupMethod === "email",
        phone_verified: signupMethod === "mobile",
        // ✅ UTM Fields - Directly saving to profiles table
        utm_source: utmParams.utm_source,
        utm_medium: utmParams.utm_medium,
        utm_campaign: utmParams.utm_campaign,
        updated_at: new Date().toISOString(),
        last_seen: new Date().toISOString(),
        is_active: true,
        profile_completion_percentage: existingProfile ? existingProfile.profile_completion_percentage : 30,
        notification_preferences: {
          sms: false,
          push: true,
          email: true
        },
        privacy_settings: {
          show_email: false,
          show_phone: false,
          profile_public: true
        }
      };

      let result;
      
      if (existingProfile) {
        // Update existing profile - preserve existing UTM if new ones are null
        if (!profileData.utm_source && existingProfile.utm_source) {
          profileData.utm_source = existingProfile.utm_source;
        }
        if (!profileData.utm_medium && existingProfile.utm_medium) {
          profileData.utm_medium = existingProfile.utm_medium;
        }
        if (!profileData.utm_campaign && existingProfile.utm_campaign) {
          profileData.utm_campaign = existingProfile.utm_campaign;
        }

        const { error: updateError } = await supabase
          .from('profiles')
          .update(profileData)
          .eq('id', user.id);

        if (updateError) {
          console.error("Error updating profile:", updateError);
          return { success: false, error: updateError.message };
        }
        
        result = { success: true, action: "updated" };
      } else {
        // Create new profile with UTM data
        profileData.created_at = new Date().toISOString();
        profileData.referral_code = generateReferralCode(formData.name.trim());
        
        const { error: insertError } = await supabase
          .from('profiles')
          .insert(profileData);

        if (insertError) {
          console.error("Error creating profile:", insertError);
          return { success: false, error: insertError.message };
        }
        
        result = { success: true, action: "created" };
      }

      console.log(`✅ Profile ${result.action} successfully with UTM data:`, {
        utm_source: profileData.utm_source,
        utm_medium: profileData.utm_medium,
        utm_campaign: profileData.utm_campaign,
        user_id: user.id
      });

      return result;

    } catch (error) {
      console.error("Error creating/updating profile:", error);
      return { success: false, error: error.message };
    }
  };

  // Generate username from full name
  const generateUsername = async (fullName) => {
    if (!supabase) return `user_${Date.now().toString().slice(-6)}`;

    const baseUsername = fullName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .substring(0, 25);
    
    if (!baseUsername) {
      return `user_${Date.now().toString().slice(-6)}`;
    }
    
    let username = baseUsername;
    let counter = 1;
    let isUnique = false;
    
    while (!isUnique) {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .maybeSingle();
        
      if (!existingUser) {
        isUnique = true;
      } else {
        username = `${baseUsername}_${counter}`;
        counter++;
        if (counter > 100) {
          username = `user_${Date.now().toString().slice(-6)}`;
          break;
        }
      }
    }
    
    return username;
  };

  // Generate referral code
  const generateReferralCode = (name) => {
    const prefix = name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .substring(0, 3);
    
    const validPrefix = prefix || 'USR';
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `${validPrefix}${randomNum}`;
  };

  // Check if user already exists in profiles table
  const checkUserExists = async () => {
    if (!supabase) return { exists: false, user: null };

    try {
      const identifier = signupMethod === "email" 
        ? formData.email.trim() 
        : formData.phone;
      
      const column = signupMethod === "email" ? "email" : "phone";
      
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone')
        .eq(column, identifier)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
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

  // Validation functions
  const validateName = (name) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    if (name.trim().length > 100) return "Name cannot exceed 100 characters";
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
    const nameError = validateName(formData.name);
    let emailError = "";
    let phoneError = "";

    if (signupMethod === "email") {
      emailError = validateEmail(formData.email);
    } else {
      phoneError = validatePhone(formData.phone);
    }

    const errors = {
      name: nameError,
      email: emailError,
      phone: phoneError,
    };

    setFormErrors(errors);
    return !nameError && !emailError && !phoneError;
  };

  // Step 1: Check user and send OTP
  const handleSendOTP = async () => {
    // Validate form
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setIsCheckingUser(true);
    setExistingUserMessage("");
    setProfileCreated(false);

    try {
      // Check if user already exists
      const { exists, user } = await checkUserExists();

      if (exists) {
        const message = signupMethod === "email" 
          ? `Email already registered. Welcome back ${user?.full_name || 'User'}! Please login.`
          : `Phone number already registered. Welcome back ${user?.full_name || 'User'}! Please login.`;
        
        setExistingUserMessage(message);
        setIsCheckingUser(false);
        return;
      }

      // User doesn't exist, send OTP with UTM data in metadata
      let result;
      
      if (signupMethod === "email") {
        result = await sendEmailOtp(formData.email.trim(), {
          data: {
            full_name: formData.name.trim(),
            utm_source: utmParams.utm_source,
            utm_medium: utmParams.utm_medium,
            utm_campaign: utmParams.utm_campaign,
          }
        });
      } else {
        result = await sendPhoneOtp(formData.phone, {
          data: {
            full_name: formData.name.trim(),
            utm_source: utmParams.utm_source,
            utm_medium: utmParams.utm_medium,
            utm_campaign: utmParams.utm_campaign,
          }
        });
      }

      console.log("OTP send result:", result);

      if (result?.success) {
        setShowOtpInput(true);
        toast.success(`OTP sent to your ${signupMethod === "email" ? "email" : "phone"}`);
        console.log("OTP sent successfully with UTM data");
      } else {
        toast.error(result?.error || "Failed to send OTP. Please try again.");
      }

    } catch (error) {
      console.error("Error in handleSendOTP:", error);
      toast.error("An error occurred while sending OTP. Please try again.");
    } finally {
      setIsCheckingUser(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyAndSignup = async () => {
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setOtpError("Please enter 6-digit OTP");
      return;
    }

    setOtpError("");

    try {
      // Verify OTP using auth store function
      const result = await verifyOtp(otpCode);
      console.log("OTP verify result:", result);
      
      if (!result?.success) {
        setOtpError(result?.error || "Invalid OTP");
        return;
      }

      // OTP verified successfully
      toast.success("OTP verified successfully! Creating your account...");
      
    } catch (error) {
      console.error("Error verifying OTP:", error);
      setOtpError("Failed to verify OTP. Please try again.");
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    if (resendCountdown > 0) {
      toast.error(`Please wait ${resendCountdown} seconds before resending`);
      return;
    }

    try {
      const result = await resendOtp({
        data: {
          utm_source: utmParams.utm_source,
          utm_medium: utmParams.utm_medium,
          utm_campaign: utmParams.utm_campaign,
        }
      });
      console.log("Resend OTP result:", result);
      
      if (result?.success) {
        setOtp(["", "", "", "", "", ""]);
        setOtpError("");
        toast.success("New OTP sent successfully!");
      } else {
        toast.error(result?.error || "Failed to resend OTP");
      }
    } catch (error) {
      console.error("Error resending OTP:", error);
      toast.error("Failed to resend OTP. Please try again.");
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: "" }));
    }
    if (existingUserMessage) {
      setExistingUserMessage("");
    }
  };

  // Handle OTP input
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }

    if (otpError) setOtpError("");
  };

  // Handle backspace in OTP inputs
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

  // Format time remaining
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Handle visit sheconomy.in
  const handleVisitSheconomy = () => {
    window.location.href = "https://sheconomy.in";
  };

  // Handle close modal
  const handleCloseModal = () => {
    setShowSuccessModal(false);
    setProfileCreated(false);
    setFormData({ name: "", email: "", phone: "" });
    setOtp(["", "", "", "", "", ""]);
    setShowOtpInput(false);
    setOtpError("");
    setExistingUserMessage("");
    resetOtpState();
  };

  // Check if OTP is expired
  const isOtpExpiredState = isOtpExpired();

  const totalLoading = isLoading || isCheckingUser;

  // Get source display name
  const getSourceDisplay = () => {
    if (utmParams.utm_campaign) return utmParams.utm_campaign;
    if (utmParams.utm_source) return utmParams.utm_source;
    return "Direct";
  };

  return (
    <>
      {/* Success Modal with UTM Display */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-[90%] mx-4 shadow-2xl"
          >
            <div className="text-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-gradient-to-r from-[#da1d5c] to-[#eb5b4c] flex items-center justify-center mb-4 sm:mb-6">
                <Check className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>
              
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                Thank You! 🎉
              </h3>
              
              <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                {successMessage}
              </p>
              
              {/* UTM Source Display */}
              {(utmParams.utm_source || utmParams.utm_campaign) && (
                <div className="mb-4 p-3 bg-gradient-to-r from-pink-50 to-orange-50 border border-pink-100 rounded-xl">
                  <div className="flex items-center justify-center gap-2 text-xs">
                    <Info className="w-4 h-4 text-[#da1d5c]" />
                    <span className="text-gray-700">
                      You came from: <span className="font-semibold text-[#da1d5c]">{getSourceDisplay()}</span>
                    </span>
                  </div>
                </div>
              )}
              
              <div className="p-4 rounded-xl bg-gradient-to-r from-pink-50 to-orange-50 border border-pink-100 mb-6">
                <p className="text-sm text-gray-700 mb-2 font-semibold">
                  Welcome {formData.name}! Next Steps:
                </p>
                <ul className="text-left text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>Complete your profile for better recommendations</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>Explore women-led businesses and products</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>Join exclusive community events</span>
                  </li>
                </ul>
              </div>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleVisitSheconomy}
                  className="bg-gradient-to-r from-[#da1d5c] to-[#eb5b4c] text-white hover:from-[#eb5b4c] hover:to-[#da1d5c] rounded-xl font-semibold py-3 px-4 flex items-center justify-center gap-2 transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  Visit Sheconomy.in
                  <ExternalLink className="w-4 h-4" />
                </button>
                
                <button
                  onClick={handleCloseModal}
                  className="border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl font-semibold py-3 px-4 transition-all duration-300"
                >
                  Close
                </button>
              </div>
              
              <p className="text-xs text-gray-500 mt-4">
                You will be redirected to https://sheconomy.in
              </p>
            </div>
          </motion.div>
        </div>
      )}

      {/* Main Form */}
      <section id="signup" className="py-12 sm:py-16 md:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#da1d5c] via-[#eb5b4c] to-[#eb5b4c]" />
        
        <div className="container relative z-10 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 md:gap-10 items-center">
              
              {/* Left side - Content */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="text-center lg:text-left"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs sm:text-sm font-medium mb-4 sm:mb-6 backdrop-blur-sm">
                  <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  Join 10,000+ Members
                </div>
                
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 sm:mb-4 leading-tight">
                  Stay Connected With <span className="text-pink-200">Women-Led</span> Brands
                </h2>
                
                <p className="text-sm sm:text-base md:text-lg text-white/90 mb-6 sm:mb-8">
                  Get exclusive updates on new sellers, product launches, special offers, and community sessions.
                </p>

                <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
                  <div className="flex items-center gap-3 text-white">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center">
                      <Check className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                    </div>
                    <span className="text-sm sm:text-base">Early access to new products & sellers</span>
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center">
                      <Check className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                    </div>
                    <span className="text-sm sm:text-base">Exclusive member-only discounts</span>
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center">
                      <Check className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                    </div>
                    <span className="text-sm sm:text-base">Free community events & workshops</span>
                  </div>
                </div>

                {/* UTM Badge - Development only */}
                {process.env.NODE_ENV === 'development' && utmParams.utm_campaign && (
                  <div className="mt-4 p-2 bg-white/10 backdrop-blur-sm rounded-lg inline-block">
                    <p className="text-xs text-white/90">
                      📊 UTM: {utmParams.utm_source || 'direct'} | {utmParams.utm_campaign || 'none'}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-300 fill-yellow-300" />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm text-white/90">
                    Trusted by 10,000+ happy shoppers
                  </span>
                </div>
              </motion.div>

              {/* Right side - Form */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-2xl">
                  <div className="text-center mb-6 sm:mb-8">
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">Join Sheconomy — It's Free!</h3>
                    <p className="text-xs sm:text-sm text-gray-500">No spam, unsubscribe anytime</p>
                  </div>

                  {/* Existing User Message */}
                  {existingUserMessage && (
                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <Info className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-yellow-700">{existingUserMessage}</p>
                      </div>
                    </div>
                  )}

                  {/* Name Field */}
                  <div className="mb-4">
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                      Your Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter your name"
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        className={`w-full pl-12 pr-4 h-12 sm:h-14 rounded-xl border ${formErrors.name ? 'border-red-300' : 'border-gray-300'} focus:border-[#e03257] focus:ring-2 focus:ring-[#e03257]/20 outline-none transition-colors text-sm sm:text-base bg-white`}
                        required
                      />
                    </div>
                    {formErrors.name && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Method Selector */}
                  <div className="mb-4">
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                      Sign up via
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSignupMethod("email");
                          setExistingUserMessage("");
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium text-sm sm:text-base transition-all duration-300 ${
                          signupMethod === "email"
                            ? "bg-[#e03257] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
                        }`}
                      >
                        <Mail className="w-4 h-4 sm:w-5 sm:h-5" />
                        Email
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSignupMethod("mobile");
                          setExistingUserMessage("");
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium text-sm sm:text-base transition-all duration-300 ${
                          signupMethod === "mobile"
                            ? "bg-[#e03257] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
                        }`}
                      >
                        <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
                        Mobile
                      </button>
                    </div>
                  </div>
                  
                  {/* Email Field */}
                  {signupMethod === "email" && (
                    <div className="mb-4">
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                        <input
                          type="email"
                          placeholder="Enter your email"
                          value={formData.email}
                          onChange={(e) => handleInputChange("email", e.target.value)}
                          className={`w-full pl-12 pr-4 h-12 sm:h-14 rounded-xl border ${formErrors.email ? 'border-red-300' : 'border-gray-300'} focus:border-[#e03257] focus:ring-2 focus:ring-[#e03257]/20 outline-none transition-colors text-sm sm:text-base bg-white`}
                        />
                      </div>
                      {formErrors.email && (
                        <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {formErrors.email}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {/* Phone Field */}
                  {signupMethod === "mobile" && (
                    <div className="mb-4">
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                        Mobile Number *
                      </label>
                      <div className={`h-12 sm:h-14 overflow-hidden rounded-xl border ${formErrors.phone ? 'border-red-300' : 'border-gray-300'} focus-within:border-[#e03257] focus-within:ring-2 focus-within:ring-[#e03257]/20 transition-colors`}>
                        <PhoneInput
                          international
                          defaultCountry="IN"
                          value={formData.phone}
                          onChange={(value) => handleInputChange("phone", value || "")}
                          placeholder="Enter your mobile number"
                          className="phone-input h-full"
                        />
                      </div>
                      {formErrors.phone && (
                        <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {formErrors.phone}
                        </p>
                      )}
                    </div>
                  )}

                  {/* OTP Input */}
                  {showOtpInput && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mb-4"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs sm:text-sm font-medium text-gray-700">
                          Enter OTP *
                        </label>
                        
                        {/* Timer Display */}
                        {expiryCountdown > 0 && !isOtpExpiredState && (
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Clock className="w-3 h-3" />
                            <span>Expires in: {formatTime(expiryCountdown)}</span>
                          </div>
                        )}
                        
                        {/* Resend Button */}
                        {resendCountdown < 30 ? (
                          <button
                            type="button"
                            onClick={handleResendOTP}
                            disabled={totalLoading}
                            className="text-xs text-[#e03257] hover:text-[#c02b4d] font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Resend OTP
                          </button>
                        ) : (
                          <p className="text-xs text-gray-500">
                            Resend in {30 - resendCountdown}s
                          </p>
                        )}
                      </div>
                      
                      {/* OTP Input Boxes */}
                      <div className="flex gap-2 justify-center mb-2">
                        {[0, 1, 2, 3, 4, 5].map((index) => (
                          <input
                            key={index}
                            id={`otp-${index}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={otp[index]}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            disabled={isOtpExpiredState || totalLoading}
                            className={`w-10 h-10 sm:w-12 sm:h-12 text-center text-lg font-bold rounded-lg border ${
                              isOtpExpiredState
                                ? 'border-red-300 bg-red-50 cursor-not-allowed'
                                : 'border-gray-300 focus:border-[#e03257] focus:ring-2 focus:ring-[#e03257]/20'
                            } outline-none transition-colors`}
                          />
                        ))}
                      </div>
                      
                      {otpError && (
                        <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {otpError}
                        </p>
                      )}
                      
                      {/* Expired Warning */}
                      {isOtpExpiredState && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                          <p className="text-xs text-red-700">
                            OTP has expired. Please request a new one.
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="button"
                    onClick={showOtpInput ? handleVerifyAndSignup : handleSendOTP}
                    className="w-full mt-6 h-12 sm:h-14 text-sm sm:text-base bg-gradient-to-r from-[#e03257] to-[#df2e58] text-white hover:from-[#df2e58] hover:to-[#e03257] rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl"
                    disabled={totalLoading || (showOtpInput && isOtpExpiredState)}
                  >
                    {totalLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        {showOtpInput ? "Verifying..." : "Checking..."}
                      </div>
                    ) : showOtpInput ? (
                      <>
                        Verify OTP & Signup
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </>
                    ) : (
                      <>
                        Send OTP
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </>
                    )}
                  </button>

                  {/* Security Note */}
                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
                    <Shield className="w-3 h-3 sm:w-4 sm:h-4" />
                    Your information is secure and will never be shared
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        <style jsx global>{`
          .phone-input .PhoneInput {
            height: 100%;
          }
          .phone-input .PhoneInputInput {
            height: 100%;
            width: 100%;
            border: none;
            outline: none;
            padding-left: 12px;
            padding-right: 12px;
            font-size: 0.875rem;
            background: transparent;
          }
          .phone-input .PhoneInputInput:focus {
            outline: none;
            box-shadow: none;
          }
          .phone-input .PhoneInputCountry {
            height: 100%;
            padding-left: 12px;
          }
          .phone-input .PhoneInputCountrySelect {
            height: 100%;
          }
          @media (min-width: 640px) {
            .phone-input .PhoneInputInput {
              font-size: 1rem;
            }
          }
        `}</style>
      </section>
    </>
  );
};

export default SignupForm;