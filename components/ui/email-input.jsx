"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Mail, ShieldCheck, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const POPULAR_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'aol.com',
  'icloud.com',
  'protonmail.com',
  'live.com',
  'msn.com',
  'rediffmail.com',
  'ymail.com',
  'zoho.com'
];

const EmailInput = ({
  value = '',
  onChange,
  onBlur,
  placeholder = 'Enter your email',
  className = '',
  error = '',
  required = false,
  disabled = false,
  autoComplete = 'email',
  id,
  name,
  // Auth and verification props
  checkAuth = false,
  showVerifyButton = false,
  verifiedValue = '', // The verified email value
  onVerifyClick,
  ...props
}) => {
  const { toast } = useToast();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isFromAuthUser, setIsFromAuthUser] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Check if current value matches verified value
  // Normalize and compare emails case-insensitively for accurate verification state
  const normalizeEmail = (e) => (e || "").toLowerCase().trim();
  const isCurrentlyVerified =
    !!verifiedValue && normalizeEmail(value) === normalizeEmail(verifiedValue);

  // Check if email is valid for verification
  const isEmailValidForVerification = (email) => {
    return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Check if email belongs to authenticated user (only if checkAuth=true)
  const checkEmailInAuth = async (email) => {
    if (!checkAuth || !email || !isEmailValidForVerification(email)) {
      setIsFromAuthUser(false);
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.user) {
        setIsFromAuthUser(false);
        return;
      }

      const authUserEmail = normalizeEmail(session.user.email);
      const enteredEmail = normalizeEmail(email);

      setIsFromAuthUser(authUserEmail === enteredEmail);
      
    } catch (error) {
      console.error('Error checking email in auth:', error);
      setIsFromAuthUser(false);
    }
  };

  // Handle verify button click
  const handleVerifyClick = async () => {
    if (!isEmailValidForVerification(value)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address to verify",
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
      checkEmailInAuth(value);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [value, checkAuth]);

  // Generate suggestions based on current input
  const generateSuggestions = (inputValue) => {
    if (!inputValue || !inputValue.includes('@')) {
      return [];
    }

    const [localPart, domainPart] = inputValue.split('@');
    if (!localPart || domainPart === undefined) {
      return [];
    }

    if (domainPart === '') {
      return POPULAR_DOMAINS.map(domain => `${localPart}@${domain}`);
    }

    const matchingDomains = POPULAR_DOMAINS.filter(domain =>
      domain.toLowerCase().startsWith(domainPart.toLowerCase())
    );

    return matchingDomains.map(domain => `${localPart}@${domain}`);
  };

  // Update suggestions when input changes
  useEffect(() => {
    const newSuggestions = generateSuggestions(value);
    setSuggestions(newSuggestions);
    setSelectedIndex(-1);
  }, [value]);

  // Handle input change
  const handleInputChange = (e) => {
    const newValue = e.target.value;
    
    // Don't allow changes if email belongs to auth user and checkAuth is enabled
    if (isFromAuthUser && checkAuth) {
      return;
    }
    
    onChange(newValue);
    
    const newSuggestions = generateSuggestions(newValue);
    if (newSuggestions.length > 0 && document.activeElement === inputRef.current) {
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  // Handle input focus
  const handleFocus = () => {
    if (suggestions.length > 0 && !(isFromAuthUser && checkAuth)) {
      setShowSuggestions(true);
    }
  };

  // Handle input blur
  const handleBlur = (e) => {
    setTimeout(() => {
      setShowSuggestions(false);
      setSelectedIndex(-1);
      if (onBlur) {
        onBlur(e);
      }
    }, 150);
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    if (isFromAuthUser && checkAuth) return;
    
    onChange(suggestion);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0 || (isFromAuthUser && checkAuth)) {
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSuggestionClick(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
      case 'Tab':
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          e.preventDefault();
          handleSuggestionClick(suggestions[selectedIndex]);
        } else {
          setShowSuggestions(false);
          setSelectedIndex(-1);
        }
        break;
    }
  };

  const baseInputClasses = "w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-colors";
  const errorClasses = error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : "border-gray-300";
  
  // Only apply disabled styles if it's from auth user AND checkAuth is enabled
  const authDisabledClasses = (isFromAuthUser && checkAuth) ? "bg-gray-100 cursor-not-allowed opacity-75" : "";
  const inputClasses = `${baseInputClasses} ${errorClasses} ${authDisabledClasses} ${className}`;

  // Determine if input should be effectively disabled
  const isEffectivelyDisabled = disabled || (isFromAuthUser && checkAuth);

  // Check if verify button should be enabled
  const shouldShowVerifyButton =
    showVerifyButton &&
    isEmailValidForVerification(value) &&
    !isCurrentlyVerified &&
    !(checkAuth && isFromAuthUser);

  // Calculate right padding based on what features are enabled
  const getRightPadding = () => {
    if (shouldShowVerifyButton || (showVerifyButton && isCurrentlyVerified)) return 'pr-24';
    if (showSuggestions && suggestions.length > 0) return 'pr-10';
    return '';
  };

  return (
    <TooltipProvider>
      <div className="relative">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Mail className="h-4 w-4 text-gray-400" />
          </div>
          
          <input
            ref={inputRef}
            type="email"
            value={value}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`${inputClasses} pl-10 ${getRightPadding()}`}
            required={required}
            disabled={isEffectivelyDisabled}
            autoComplete={autoComplete}
            id={id}
            name={name}
            {...props}
          />

          {/* Right side icons - only show when relevant props are passed */}
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center gap-1">
            {/* Auth lock indicator - only show when checkAuth=true and email belongs to auth user */}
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
                  <div className="font-medium mb-1">Account Email</div>
                  <div className="text-gray-600">
                    This email is associated with your authenticated account and cannot be modified here.
                  </div>
                </TooltipContent>
              </Tooltip>
            )}

            {/* Verify button - only show when conditions are met */}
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

            {/* Verified indicator - only show when current value matches verified value */}
            {showVerifyButton && isCurrentlyVerified && (
              <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-md">
                <ShieldCheck className="h-3 w-3" />
                <span>Verified</span>
              </div>
            )}

            {/* Suggestions dropdown indicator - only show when there are suggestions and not locked by auth */}
            {showSuggestions && suggestions.length > 0 && !(isFromAuthUser && checkAuth) && (
              <div className="flex items-center pointer-events-none">
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>
            )}
          </div>
        </div>

        {/* Suggestions dropdown - only show when not locked by auth */}
        {showSuggestions && suggestions.length > 0 && !(isFromAuthUser && checkAuth) && (
          <div
            ref={suggestionsRef}
            className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          >
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion}
                type="button"
                className={`w-full px-4 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors ${
                  index === selectedIndex ? 'bg-pink-50 text-pink-700' : 'text-gray-700'
                } ${index === 0 ? 'rounded-t-lg' : ''} ${
                  index === suggestions.length - 1 ? 'rounded-b-lg' : ''
                }`}
                onClick={() => handleSuggestionClick(suggestion)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <div className="flex items-center">
                  <Mail className="h-3 w-3 text-gray-400 mr-2" />
                  <span className="truncate">{suggestion}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Error message */}
        {error && (
          <p className="mt-1 text-sm text-red-600">{error}</p>
        )}
      </div>
    </TooltipProvider>
  );
};

export default EmailInput;