import React, { useMemo, useState, useEffect, useRef } from "react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { ShieldCheck, Lock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function PhoneNumberInput({
  value,
  onChange,
  onValidityChange,
  label,
  error,
  className = "",
  disabled = false,
  preferredCountries = ["us", "in", "gb", "ca", "au"],
  defaultCountry = "us",
  placeholder = "+1 555 123 4567",
  // New auth and verification props
  checkAuth = false,
  showVerifyButton = false,
  verifiedValue = "", // The verified phone value
  onVerifyClick,
  selectedCountry = null, // Allow parent to control selected country
  ...rest
}) {
  const { toast } = useToast();
  const [isFromAuthUser, setIsFromAuthUser] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [currentCountry, setCurrentCountry] = useState(selectedCountry || defaultCountry);
  
  const internalValue = useMemo(() => (value ? value.replace(/^\+/, "") : ""), [value]);

  // Update internal country state when selectedCountry prop changes
  useEffect(() => {
    if (selectedCountry) {
      setCurrentCountry(selectedCountry);
    }
  }, [selectedCountry]);

  // Check if current value matches verified value
  // Normalize phone numbers (compare digits only) to avoid formatting mismatches
  const normalizePhone = (p) => (p || "").toString().replace(/\D/g, "");
  const isCurrentlyVerified =
    !!verifiedValue && normalizePhone(value) === normalizePhone(verifiedValue);

  const validateE164 = (next) => {
    if (!next) return false;
    const withPlus = next.startsWith("+") ? next : `+${next}`;
    return /^\+[1-9]\d{6,14}$/.test(withPlus);
  };

  // Check if phone belongs to authenticated user (only if checkAuth=true)
  const checkPhoneInAuth = async (phone) => {
    if (!checkAuth || !phone || !validateE164(phone)) {
      setIsFromAuthUser(false);
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.user) {
        setIsFromAuthUser(false);
        return;
      }

      const authUserPhone = session.user.phone || "";
      setIsFromAuthUser(normalizePhone(authUserPhone) === normalizePhone(phone));
      
    } catch (error) {
      console.error('Error checking phone in auth:', error);
      setIsFromAuthUser(false);
    }
  };

  // Handle verify button click
  const handleVerifyClick = async () => {
    if (!validateE164(value)) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number to verify",
        variant: "destructive",
      });
      return;
    }

    setIsSendingOTP(true);
    try {
      if (onVerifyClick) {
        await onVerifyClick();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to send verification code",
        variant: "destructive",
      });
    } finally {
      setIsSendingOTP(false);
    }
  };

  // Debounced auth check (only if checkAuth=true)
  useEffect(() => {
    if (!checkAuth) return;

    const timeoutId = setTimeout(() => {
      checkPhoneInAuth(value);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [value, checkAuth]);

  const handleChange = (val, data, evt, formattedValue) => {
    // Don't allow changes if phone belongs to auth user and checkAuth is enabled
    if (isFromAuthUser && checkAuth) {
      return;
    }
    
    const withPlus = val ? `+${val.replace(/^\+/, "")}` : "";
    const isValid = validateE164(withPlus);
    onChange?.(withPlus);
    onValidityChange?.(isValid, { country: data, formattedValue, raw: val });
  };

  // Determine if input should be effectively disabled
  const isEffectivelyDisabled = disabled || (isFromAuthUser && checkAuth);

  // Check if verify button should be enabled
  const shouldShowVerifyButton = showVerifyButton && 
    !isCurrentlyVerified && 
    !(checkAuth && isFromAuthUser) && 
    validateE164(value);

  return (
    <TooltipProvider>
      <div className={className}>
        {label ? (
          <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
        ) : null}
        
        <div className="relative">
          <PhoneInput
            country={currentCountry}
            preferredCountries={preferredCountries}
            enableSearch
            value={internalValue}
            disabled={isEffectivelyDisabled}
            onChange={handleChange}
            inputStyle={{
              width: "100%",
              height: "48px",
              borderRadius: "0.5rem",
              borderColor: error ? "#fca5a5" : "#d1d5db",
              backgroundColor: error ? "#fef2f2" : isEffectivelyDisabled ? "#f9fafb" : "#ffffff",
              paddingLeft: "52px",
              paddingRight: shouldShowVerifyButton || (showVerifyButton && isCurrentlyVerified) ? "100px" : "16px",
              color: isEffectivelyDisabled ? "#6b7280" : "#111827",
              cursor: isEffectivelyDisabled ? "not-allowed" : "text",
            }}
            buttonStyle={{
              borderTopLeftRadius: "0.5rem",
              borderBottomLeftRadius: "0.5rem",
              backgroundColor: isEffectivelyDisabled ? "#f3f4f6" : "#ffffff",
              borderColor: error ? "#fca5a5" : "#d1d5db",
              cursor: isEffectivelyDisabled ? "not-allowed" : "pointer",
            }}
            placeholder={placeholder}
            {...rest}
          />

          {/* Right side icons */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2 z-10">
            {/* Auth lock indicator */}
            {checkAuth && isFromAuthUser && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-md cursor-help"
                  >
                    <Lock className="h-3 w-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <div className="font-medium mb-1">Account Phone Number</div>
                  <div className="text-gray-600">
                    This phone number is associated with your authenticated account and cannot be modified here.
                  </div>
                </TooltipContent>
              </Tooltip>
            )}

            {/* Verify button */}
            {shouldShowVerifyButton && (
              <button
                type="button"
                onClick={handleVerifyClick}
                disabled={isSendingOTP}
                className="flex items-center gap-1 text-xs text-green-600 bg-green-50 hover:bg-green-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed px-2 py-1 rounded-md transition-colors"
              >
                {isSendingOTP ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-600"></div>
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    <span>Verify</span>
                  </>
                )}
              </button>
            )}

            {/* Verified indicator */}
            {showVerifyButton && isCurrentlyVerified && (
              <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-md">
                <ShieldCheck className="h-3 w-3" />
                <span>Verified</span>
              </div>
            )}
          </div>
        </div>

        {error ? (
          <p className="text-red-600 text-sm mt-1">{error}</p>
        ) : null}
      </div>
    </TooltipProvider>
  );
}