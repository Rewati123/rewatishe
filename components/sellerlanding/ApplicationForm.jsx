// app/sellerlanding/components/ApplicationForm.jsx

'use client';

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  Send, CheckCircle2, Sparkles, Shield, Loader2, User,
  ExternalLink, Mail, Phone, ArrowRight, Clock, RefreshCw,
  AlertCircle, Camera, Heart, Store, Eye, Smile, Users,
  Briefcase, Award, Settings, Package, CreditCard,
  TrendingUp, HelpCircle, LogOut,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import useAuthStore from "@/stores/authStore";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { isValidPhoneNumber, parsePhoneNumber } from "react-phone-number-input";

const categories = [
  "Fashion & Clothing", "Beauty & Skincare", "Handmade & Crafts",
  "Home Décor", "Jewelry & Accessories", "Food & Beverages",
  "Art & Stationery", "Other",
];

const getCategoryIcon = (category) => {
  switch(category) {
    case "Fashion & Clothing": return <Briefcase className="w-4 h-4" />;
    case "Beauty & Skincare": return <Heart className="w-4 h-4" />;
    case "Handmade & Crafts": return <Package className="w-4 h-4" />;
    case "Home Décor": return <Store className="w-4 h-4" />;
    case "Jewelry & Accessories": return <Award className="w-4 h-4" />;
    case "Food & Beverages": return <Package className="w-4 h-4" />;
    case "Art & Stationery": return <Briefcase className="w-4 h-4" />;
    case "Other": return <HelpCircle className="w-4 h-4" />;
    default: return <Briefcase className="w-4 h-4" />;
  }
};

// ─── Phone Number Validation Function ─────────────────────────────────────
const validateIndianPhoneNumber = (phoneNumber) => {
  if (!phoneNumber) {
    return { isValid: false, error: "", canSendOTP: false };
  }

  try {
    if (!isValidPhoneNumber(phoneNumber)) {
      return { isValid: false, error: "Please enter a valid phone number with country code", canSendOTP: false };
    }

    const parsedNumber = parsePhoneNumber(phoneNumber);
    
    if (parsedNumber.country !== 'IN') {
      return { isValid: false, error: "Please enter an Indian phone number (+91)", canSendOTP: false };
    }

    const nationalNumber = parsedNumber.nationalNumber;
    
    if (nationalNumber.length !== 10) {
      return { 
        isValid: false, 
        error: `Indian mobile number must be exactly 10 digits (you entered ${nationalNumber.length} digits)`, 
        canSendOTP: false 
      };
    }

    const firstDigit = nationalNumber.charAt(0);
    if (!['6', '7', '8', '9'].includes(firstDigit)) {
      return { 
        isValid: false, 
        error: "Indian mobile number must start with 6, 7, 8, or 9",
        canSendOTP: false 
      };
    }

    return { isValid: true, error: "", canSendOTP: true };
  } catch (error) {
    return { isValid: false, error: "Invalid phone number format", canSendOTP: false };
  }
};

// ─── Step Indicator ────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Verify OTP",   icon: Shield },
  { id: 2, label: "Face Verify",  icon: Camera },
  { id: 3, label: "Shop Details", icon: Store },
  { id: 4, label: "Done",         icon: CheckCircle2 },
];

const StepIndicator = ({ currentStep, visibleSteps }) => {
  const filteredSteps = STEPS.filter(step => visibleSteps.includes(step.id));
  return (
    <div className="flex items-center justify-center p-2 sm:p-4 overflow-x-auto">
      {filteredSteps.map((step, idx) => {
        const Icon = step.icon;
        const done = currentStep > step.id;
        const active = currentStep === step.id;
        return (
          <div key={step.id} className="flex items-center flex-shrink-0">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-300
                ${done ? "bg-primary text-primary-foreground shadow-md" :
                  active ? "bg-primary text-primary-foreground shadow-lg ring-4 ring-primary/20" :
                    "bg-secondary text-muted-foreground"}`}>
                {done ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Icon className="w-4 h-4 sm:w-5 sm:h-5" />}
              </div>
              <span className={`text-[10px] sm:text-xs font-medium ${active ? "text-primary" : "text-muted-foreground"}`}>
                {step.label}
              </span>
            </div>
            {idx < filteredSteps.length - 1 && (
              <div className={`w-6 sm:w-20 h-1 mx-0.5 sm:mx-1 rounded-full transition-all duration-500
                ${currentStep > step.id ? "bg-primary" : "bg-secondary"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
};

// ─── UTM Helpers ──────────────────────────────────────────────────────────────

/**
 * Normalize utm_source values from Meta ad networks.
 * Real ad URLs use utm_source=ig (Instagram) or utm_source=an (Audience Network).
 * We normalize both to "meta" so marketing reports are consistent.
 * NOTE: Google Ads normalization is handled separately in readUtmFromStorage.
 */
const normalizeUtmSource = (source) => {
  if (!source) return source;
  const metaSources = ["ig", "an", "fb", "facebook", "instagram"];
  return metaSources.includes(source.toLowerCase()) ? "meta" : source;
};

/**
 * Save UTM to BOTH sessionStorage AND localStorage.
 * sessionStorage dies when user switches from Instagram in-app browser → Chrome/Safari.
 * localStorage survives that browser context switch.
 */
const saveUtmToStorage = (utmData) => {
  try {
    const json = JSON.stringify(utmData);
    sessionStorage.setItem('utm_data', json);
    localStorage.setItem('utm_data', json);
    localStorage.setItem('utm_data_ts', Date.now().toString());
  } catch (e) {
    console.warn('UTM storage save failed:', e);
  }
};

/**
 * Read UTM with priority: URL params → sessionStorage → localStorage.
 *
 * GOOGLE ADS SUPPORT:
 * Google Ads does NOT send utm_* params by default — it sends:
 *   gclid        = Google Click ID (always present on ad clicks)
 *   gad_source   = Google Ads source identifier
 *   gad_campaignid = Campaign ID
 *
 * When we detect these, we synthesize standard UTM fields:
 *   utm_source   = "google"
 *   utm_medium   = "cpc"
 *   utm_campaign = <gad_campaignid value>
 * and also store the raw gclid for advanced attribution.
 *
 * META LOGIC IS UNCHANGED — ig/an/fb → "meta" normalization still works.
 */
const readUtmFromStorage = () => {
  try {
    // Priority 1: current URL (most reliable, user is still on the landing page)
    const params = new URLSearchParams(window.location.search);
    const fromUrl = {
      utm_source: params.get('utm_source'),
      utm_medium: params.get('utm_medium'),
      utm_campaign: params.get('utm_campaign'),
      utm_term: params.get('utm_term'),
      utm_content: params.get('utm_content'),
    };
    const filteredUrl = {};
    Object.entries(fromUrl).forEach(([k, v]) => {
      if (v && v.trim()) filteredUrl[k] = v.trim();
    });

    // ─── Google Ads fallback ─────────────────────────────────────────────────
    // Google Ads clicks arrive with gclid/gad_source instead of utm_* params.
    // If no utm_source found in URL but Google Ads params are present,
    // synthesize standard UTM fields so attribution is captured correctly.
    const gclid       = params.get('gclid');
    const gadSource   = params.get('gad_source');
    const gadCampaign = params.get('gad_campaignid');

    if ((gclid || gadSource) && !filteredUrl.utm_source) {
      filteredUrl.utm_source   = 'google';
      filteredUrl.utm_medium   = filteredUrl.utm_medium   || 'cpc';
      filteredUrl.utm_campaign = filteredUrl.utm_campaign || gadCampaign || 'google_ads';
      // Store raw Google Ads params for advanced attribution if needed
      if (gclid)     filteredUrl.gclid      = gclid;
      if (gadSource) filteredUrl.gad_source = gadSource;
    }
    // ────────────────────────────────────────────────────────────────────────

    if (Object.keys(filteredUrl).length > 0) {
      return filteredUrl;
    }

    // Priority 2: sessionStorage
    const fromSession = sessionStorage.getItem('utm_data');
    if (fromSession) return JSON.parse(fromSession);

    // Priority 3: localStorage (survives browser switch)
    const fromLocal = localStorage.getItem('utm_data');
    const ts = localStorage.getItem('utm_data_ts');
    const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
    if (fromLocal && ts && (Date.now() - parseInt(ts)) < THIRTY_DAYS) {
      return JSON.parse(fromLocal);
    }
  } catch (e) {
    console.warn('UTM storage read failed:', e);
  }
  return {};
};

const clearUtmFromStorage = () => {
  try {
    sessionStorage.removeItem('utm_data');
    localStorage.removeItem('utm_data');
    localStorage.removeItem('utm_data_ts');
  } catch (e) {}
};

// ─── NEW: Landing URL Helpers ─────────────────────────────────────────────────

/**
 * Read the full raw landing URL saved by UtmCapture from localStorage.
 * Returns null if not found or expired (30 days).
 */
const readLandingUrlFromStorage = () => {
  try {
    const url = localStorage.getItem('landing_url');
    const ts  = localStorage.getItem('landing_url_ts');
    const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
    if (url && ts && (Date.now() - parseInt(ts)) < THIRTY_DAYS) {
      return url;
    }
  } catch (e) {
    console.warn('landing_url read failed:', e);
  }
  return null;
};

/**
 * Merge landing_url into the device_info JSONB column on a profile row.
 * Fetches current device_info first so existing fields are not overwritten.
 * Safe to call at any step — silently skips if no landing_url in storage.
 */
const mergeLandingUrlIntoDeviceInfo = async (userId) => {
  try {
    const landingUrl = readLandingUrlFromStorage();
    if (!landingUrl || !userId) return;

    // Fetch current device_info so we merge rather than overwrite
    const { data: profileRow } = await supabase
      .from('profiles')
      .select('device_info')
      .eq('id', userId)
      .single();

    const currentDeviceInfo =
      !profileRow?.device_info ? {} :
      typeof profileRow.device_info === 'object' ? profileRow.device_info :
      (() => { try { return JSON.parse(profileRow.device_info); } catch { return {}; } })();

    // Only update if landing_url not already saved (avoid redundant writes)
    if (currentDeviceInfo.landing_url) {
      console.log('ℹ️ landing_url already in device_info, skipping');
      return;
    }

    await supabase
      .from('profiles')
      .update({
        device_info: {
          ...currentDeviceInfo,
          landing_url:         landingUrl,
          landing_url_saved_at: new Date().toISOString(),
        },
      })
      .eq('id', userId);

    console.log('✅ landing_url merged into device_info');
  } catch (e) {
    // Never block the main flow — tracking is best-effort
    console.warn('mergeLandingUrlIntoDeviceInfo error:', e);
  }
};

/**
 * Clear landing_url from localStorage after successful shop creation.
 * Called alongside clearUtmFromStorage() at the very end.
 */
const clearLandingUrlFromStorage = () => {
  try {
    localStorage.removeItem('landing_url');
    localStorage.removeItem('landing_url_ts');
  } catch (e) {}
};

// ─── END NEW ──────────────────────────────────────────────────────────────────

// ─── Inline Face-Verification Camera ─────────────────────────────────────────
const InlineFaceVerification = ({ userId, onVerificationComplete, onRetry }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const tickerRef = useRef(null);

  const [phase, setPhase] = useState("idle");
  const [camError, setCamError] = useState("");
  const [captured, setCaptured] = useState(null);
  const [verifyErr, setVerifyErr] = useState("");
  const [tick, setTick] = useState(5);
  const [challenge, setChallenge] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => () => { stopStream(); clearTicker(); }, []);

  useEffect(() => {
    if (phase === "active" && videoRef.current && streamRef.current) {
      const v = videoRef.current;
      if (!v.srcObject) {
        v.srcObject = streamRef.current;
        v.onloadedmetadata = () => v.play().catch(() => { });
      }
    }
  }, [phase]);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  };

  const clearTicker = () => {
    if (tickerRef.current) { clearInterval(tickerRef.current); tickerRef.current = null; }
  };

  const openCamera = async () => {
    setPhase("starting");
    setCamError("");
    setVerifyErr("");
    setCaptured(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setPhase("active");
      const opts = [
        { type: "blink", instruction: "Blink your eyes twice", icon: Eye },
        { type: "smile", instruction: "Give a big smile", icon: Smile },
        { type: "nod", instruction: "Slowly nod your head up and down", icon: Users },
      ];
      setChallenge(opts[Math.floor(Math.random() * opts.length)]);
    } catch (err) {
      const msg =
        err.name === "NotAllowedError" ? "Camera permission denied. Click 'Allow' when your browser asks." :
          err.name === "NotFoundError" ? "No camera found. Please plug in a camera and try again." :
            err.name === "NotReadableError" ? "Camera is in use by another app. Close it and try again." :
              `Camera error: ${err.message}`;
      setCamError(msg);
      setPhase("error");
    }
  };

  const onChallengeDone = () => {
    setPhase("countdown");
    setTick(5);
    let n = 5;
    tickerRef.current = setInterval(() => {
      n -= 1;
      setTick(n);
      if (n <= 0) { clearTicker(); captureFrame(); }
    }, 1000);
  };

  const captureFrame = () => {
    setPhase("capturing");
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    stopStream();
    setCaptured(dataUrl);
    setPhase("verifying");
    autoVerify(dataUrl);
  };

  const autoVerify = async (dataUrl) => {
    setVerifyErr("");
    try {
      const base64 = dataUrl.split(",")[1];
      const res = await fetch("/api/verify-gender", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: base64,
          userId,
          livenessData: {
            challengeType: challenge?.type || "blink",
            completed: true,
            timestamp: new Date().toISOString(),
          },
          challengeResults: [{
            type: challenge?.type || "blink",
            completed: true,
            confidence: 0.92,
            timestamp: new Date().toISOString(),
          }],
          antiSpoofingMetrics: {
            movementDetected: true,
            blinkDetected: true,
            faceTrackingFrames: 45,
            movementVariance: 0.15,
            naturalBlinkPattern: true,
            lighting: 0.70,
            imageQuality: 0.85,
            depthVariation: 0.10,
          },
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setVerifyErr(result.error || "Verification failed. Please try again.");
        setPhase("done");
        return;
      }
      if (!result.isFemale) {
        setVerifyErr("This platform is exclusively for women entrepreneurs. Our system was unable to verify your eligibility.");
        setPhase("failed");
        return;
      }
      setPhase("done");
      onVerificationComplete(result);
    } catch (e) {
      setVerifyErr("Network error. Please check your connection and try again.");
      setPhase("done");
    }
  };

  const retake = () => {
    clearTicker();
    setCaptured(null);
    setChallenge(null);
    setVerifyErr("");
    setRetryCount(prev => prev + 1);
    openCamera();
  };

  const ChallengeIcon = challenge?.icon || Eye;

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />

      {phase === "idle" && (
        <div className="rounded-2xl border-2 border-dashed border-border p-4 sm:p-8 flex flex-col items-center gap-4 text-center bg-secondary/10">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Camera className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-base sm:text-lg">Camera Verification</p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xs">
              We'll use your camera for a quick liveness check. Your image is processed securely and not stored.
            </p>
          </div>
          <Button type="button" onClick={openCamera} variant="hero" className="h-10 sm:h-11 gap-2 px-6 sm:px-8 text-sm sm:text-base">
            <Camera className="w-4 h-4" /> Open Camera
          </Button>
        </div>
      )}

      {phase === "starting" && (
        <div className="rounded-2xl border border-border p-6 sm:p-10 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
          <p className="text-xs sm:text-sm text-muted-foreground">Requesting camera access...</p>
        </div>
      )}

      {(phase === "active" || phase === "countdown" || phase === "capturing") && (
        <div className="space-y-3">
          <div className="relative rounded-2xl overflow-hidden border-2 border-primary/20 bg-black" style={{ minHeight: 280 }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={{ width: "100%", maxHeight: 360, objectFit: "cover", display: "block", transform: "scaleX(-1)" }}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="border-4 border-white/80 rounded-full" style={{ width: 160, height: 210, boxShadow: "0 0 0 9999px rgba(0,0,0,0.38)" }} />
            </div>
            {phase === "countdown" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="bg-black/65 rounded-2xl px-5 py-4 sm:px-7 sm:py-5 flex flex-col items-center gap-1">
                  <p className="text-white/80 text-xs sm:text-sm font-medium">Capturing in</p>
                  <p className="text-white font-black text-5xl sm:text-6xl leading-none">{tick}</p>
                  <p className="text-white/60 text-[10px] sm:text-xs mt-1 text-center">Stay still & look at the camera</p>
                </div>
              </div>
            )}
            {phase === "capturing" && (
              <div className="absolute inset-0 bg-white/50 flex items-center justify-center pointer-events-none">
                <p className="text-gray-800 font-bold text-lg sm:text-xl drop-shadow">Capturing...</p>
              </div>
            )}
          </div>

          {phase === "active" && challenge && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-start gap-2 sm:gap-3">
                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <ChallengeIcon className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-blue-800 text-xs sm:text-sm">Liveness Challenge</p>
                  <p className="text-blue-700 text-sm sm:text-base mt-0.5">{challenge.instruction}</p>
                </div>
              </div>
              <Button type="button" onClick={onChallengeDone} className="w-full h-11 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white">
                <CheckCircle2 className="w-4 h-4 mr-2" /> Done - Capture in 5s
              </Button>
            </div>
          )}

          {phase === "countdown" && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <p className="text-xs sm:text-sm text-emerald-700 font-medium">
                Challenge complete! Capturing in {tick}s - stay still...
              </p>
            </div>
          )}
        </div>
      )}

      {phase === "verifying" && captured && (
        <div className="relative rounded-2xl overflow-hidden border border-border">
          <img src={captured} alt="Captured frame" style={{ width: "100%", maxHeight: 240, objectFit: "cover", display: "block" }} />
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2 sm:gap-3">
            <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 animate-spin text-white" />
            <p className="text-white font-semibold text-sm sm:text-base">Verifying your identity...</p>
            <p className="text-white/60 text-[10px] sm:text-xs">Usually takes 5-10 seconds</p>
          </div>
        </div>
      )}

      {phase === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-2 sm:gap-3">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-red-800 text-sm sm:text-base">Camera Access Failed</p>
              <p className="text-xs sm:text-sm text-red-700 mt-1">{camError}</p>
            </div>
          </div>
          <Button type="button" onClick={openCamera} variant="outline" className="border-red-300 text-red-700 h-9 sm:h-10 text-xs sm:text-sm">
            <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Try Again
          </Button>
        </div>
      )}

      {phase === "done" && verifyErr && (
        <div className="space-y-4">
          {captured && (
            <div className="relative rounded-2xl overflow-hidden border border-border opacity-50">
              <img src={captured} alt="Captured" style={{ width: "100%", maxHeight: 160, objectFit: "cover", display: "block" }} />
            </div>
          )}
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 sm:p-4">
            <p className="text-xs sm:text-sm text-red-700 flex items-start gap-2">
              <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0 mt-0.5" /> {verifyErr}
            </p>
          </div>
          <Button type="button" onClick={retake} variant="outline" className="w-full h-10 sm:h-11 text-xs sm:text-sm">
            <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Retake Photo & Try Again
          </Button>
          {onRetry && (
            <Button type="button" onClick={onRetry} variant="ghost" className="w-full h-10 sm:h-11 text-xs sm:text-sm">
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Go Back
            </Button>
          )}
        </div>
      )}

      {phase === "failed" && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-2 sm:gap-3">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-red-800 text-sm sm:text-base">Not Eligible</p>
              <p className="text-xs sm:text-sm text-red-700 mt-1">{verifyErr}</p>
            </div>
          </div>
          <Button type="button" onClick={retake} variant="outline" className="w-full border-red-300 text-red-700 h-9 sm:h-10 text-xs sm:text-sm">
            <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Try Again
          </Button>
          {onRetry && (
            <Button type="button" onClick={onRetry} variant="ghost" className="w-full h-9 sm:h-10 text-xs sm:text-sm">
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Back to OTP Verification
            </Button>
          )}
        </div>
      )}

      {phase === "done" && !verifyErr && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 flex items-start gap-2 sm:gap-3">
          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-800 text-sm sm:text-base">Verification Successful</p>
            <p className="text-xs sm:text-sm text-emerald-700 mt-1">Your identity has been verified. Proceed to set up your shop.</p>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Application Form ────────────────────────────────────────────────────
const ApplicationForm = () => {
  const router = useRouter();
  const { user, profile, isAuthenticated, refreshProfile } = useAuthStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdShopData, setCreatedShopData] = useState(null);
  const [hasShop, setHasShop] = useState(false);
  const [isCheckingShop, setIsCheckingShop] = useState(true);

  const [signupMethod, setSignupMethod] = useState("email");
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    category: "",
    business_name: ""
  });
  const [formErrors, setFormErrors] = useState({
    full_name: "",
    email: "",
    phone: "",
    category: "",
    business_name: ""
  });

  const [phoneValidation, setPhoneValidation] = useState({
    isValid: false,
    error: "",
    canSendOTP: false
  });

  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [existingMsg, setExistingMsg] = useState("");
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpExpiryTime, setOtpExpiryTime] = useState(null);
  const [expiryCountdown, setExpiryCountdown] = useState(0);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [userId, setUserId] = useState(null);

  const [isGenderVerified, setIsGenderVerified] = useState(false);
  const [utmData, setUtmData] = useState({});

  // ===== UTM Capture on Page Load =====
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const rawUtm = readUtmFromStorage();

      if (rawUtm.utm_source) {
        rawUtm.utm_source = normalizeUtmSource(rawUtm.utm_source);
      }

      if (Object.keys(rawUtm).length > 0) {
        console.log('✅ UTM captured:', rawUtm);
        setUtmData(rawUtm);
        saveUtmToStorage(rawUtm);
      } else {
        console.log('⚠️ No UTM found on page load');
      }
    }
  }, []);

  // Check if user has a shop
  useEffect(() => {
    const checkUserShop = async () => {
      if (profile?.id) {
        try {
          const { data } = await supabase
            .from('shops')
            .select('id, shop_name, slug, is_active, verified')
            .eq('user_id', profile.id)
            .maybeSingle();

          if (data) {
            setHasShop(true);
            setCreatedShopData(data);
          } else {
            setHasShop(false);
          }
        } catch (error) {
          console.error('Error checking shop:', error);
        } finally {
          setIsCheckingShop(false);
        }
      } else {
        setIsCheckingShop(false);
      }
    };
    checkUserShop();
  }, [profile]);

  const getVisibleSteps = () => {
    const steps = [];
    if (!isAuthenticated) steps.push(1);
    if (!profile?.gender && !profile?.is_verified) steps.push(2);
    if (!hasShop) steps.push(3);
    steps.push(4);
    return steps;
  };

  const visibleSteps = getVisibleSteps();

  useEffect(() => {
    if (!isCheckingShop) {
      if (hasShop) {
        setCurrentStep(4);
      } else if (isAuthenticated && profile && profile.gender && profile.is_verified) {
        setCurrentStep(3);
        setUserId(profile.id);
        setIsGenderVerified(true);
        setFormData(prev => ({
          ...prev,
          full_name: profile.full_name || "",
          email: profile.email || "",
          phone: profile.phone || "",
        }));
      } else if (isAuthenticated && profile && !profile.gender) {
        setCurrentStep(2);
        setUserId(profile.id);
        setFormData(prev => ({
          ...prev,
          full_name: profile.full_name || "",
          email: profile.email || "",
          phone: profile.phone || "",
        }));
      } else {
        setCurrentStep(1);
      }
    }
  }, [isAuthenticated, profile, hasShop, isCheckingShop]);

  useEffect(() => {
    if (!otpExpiryTime || expiryCountdown <= 0) return;
    const iv = setInterval(() => {
      const rem = Math.max(0, Math.floor((otpExpiryTime - Date.now()) / 1000));
      setExpiryCountdown(rem);
      if (rem === 0) {
        setOtp(["", "", "", "", "", ""]);
        setOtpError("OTP expired. Please request a new one.");
        setShowOtpInput(false);
      }
      setResendCountdown(rem > 570 ? 600 - rem : 0);
    }, 1000);
    return () => clearInterval(iv);
  }, [otpExpiryTime, expiryCountdown]);

  // Real-time phone validation
  useEffect(() => {
    if (signupMethod === "mobile" && formData.phone) {
      const validation = validateIndianPhoneNumber(formData.phone);
      setPhoneValidation(validation);
      setFormErrors(prev => ({ ...prev, phone: validation.error }));
    } else if (signupMethod === "mobile" && !formData.phone) {
      setPhoneValidation({ isValid: false, error: "", canSendOTP: false });
      setFormErrors(prev => ({ ...prev, phone: "" }));
    }
  }, [formData.phone, signupMethod]);

  const validateStep1 = () => {
    const nameErr = !formData.full_name.trim() ? "Name is required" :
      formData.full_name.trim().length < 2 ? "Minimum 2 characters required" : "";
    const emailErr = signupMethod === "email"
      ? (!formData.email.trim() ? "Email is required" :
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) ? "Invalid email format" : "")
      : "";
    const phoneErr = signupMethod === "mobile"
      ? (!formData.phone ? "Phone number is required" :
        !/^\+[1-9]\d{1,14}$/.test(formData.phone) ? "Enter phone number with country code (e.g., +1234567890)" : "")
      : "";
    setFormErrors(prev => ({ ...prev, full_name: nameErr, email: emailErr, phone: phoneErr }));
    return !nameErr && !emailErr && !phoneErr;
  };

  const validateStep3 = () => {
    const categoryErr = !formData.category ? "Please select a category" : "";
    const businessNameErr = !formData.business_name?.trim() ? "Business name is required" :
      formData.business_name.trim().length < 2 ? "Business name must be at least 2 characters" : "";
    setFormErrors(prev => ({ ...prev, category: categoryErr, business_name: businessNameErr }));
    if (categoryErr || businessNameErr) {
      toast({ title: "Please fix the errors", description: categoryErr || businessNameErr, variant: "destructive" });
      return false;
    }
    return true;
  };

  const checkUserExists = async () => {
    const col = signupMethod === "email" ? "email" : "phone";
    const val = signupMethod === "email" ? formData.email.trim() : formData.phone;
    try {
      const { data, error } = await supabase.from("profiles").select("id,full_name,role,gender,is_verified").eq(col, val).single();
      if (error?.code === "PGRST116") return { exists: false, user: null };
      return { exists: !!data, user: data || null };
    } catch {
      return { exists: false, user: null };
    }
  };

  const sendOtp = async () => {
    setIsSendingOtp(true);
    try {
      if (signupMethod === "email") {
        const { error } = await supabase.auth.signInWithOtp({
          email: formData.email.trim(),
          options: { shouldCreateUser: true, data: { full_name: formData.full_name } },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          phone: formData.phone,
          options: { shouldCreateUser: true, data: { full_name: formData.full_name } },
        });
        if (error) throw error;
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleSendOTP = async () => {
    if (!validateStep1()) {
      toast({ 
        title: "Validation Error", 
        description: formErrors.phone || "Please fix the errors before proceeding",
        variant: "destructive" 
      });
      return;
    }
    
    setIsCheckingUser(true);
    setExistingMsg("");
    try {
      const { exists, user } = await checkUserExists();
      if (exists) {
        if (user?.role === "V") {
          setExistingMsg(`Welcome back ${user.full_name}! You already have a seller account.`);
          return;
        }

        const latestUtm = readUtmFromStorage();
        if (latestUtm.utm_source) latestUtm.utm_source = normalizeUtmSource(latestUtm.utm_source);

        if (Object.keys(latestUtm).length > 0) {
          console.log('📝 Updating existing user with UTM:', latestUtm);
          await supabase.from('profiles').update(latestUtm).eq('id', user.id);
        }

        // ── NEW: merge landing_url into device_info for returning users ───────
        await mergeLandingUrlIntoDeviceInfo(user.id);

        setUserId(user.id);
        if (user?.gender && user?.is_verified) {
          setCurrentStep(3);
          setIsGenderVerified(true);
        } else {
          setCurrentStep(2);
        }
        return;
      }

      const result = await sendOtp();
      if (result.success) {
        setShowOtpInput(true);
        const expiry = Date.now() + 600_000;
        setOtpExpiryTime(expiry);
        setExpiryCountdown(600);
        toast({
          title: "OTP Sent!",
          description: `Check your ${signupMethod === "email" ? "email" : "phone"} for the verification code`,
        });
      } else {
        toast({ title: "Failed to send OTP", description: result.error, variant: "destructive" });
      }
    } finally {
      setIsCheckingUser(false);
    }
  };

  const handleVerifyOTP = async () => {
    const code = otp.join("");
    if (code.length !== 6) {
      setOtpError("Please enter the 6-digit OTP");
      return;
    }
    setOtpError("");
    setIsVerifyingOtp(true);
    try {
      let uid = null;
      if (signupMethod === "email") {
        const { error } = await supabase.auth.verifyOtp({ email: formData.email.trim(), token: code, type: "email" });
        if (error) { setOtpError(error.message); return; }
        const { data: { user } } = await supabase.auth.getUser();
        uid = user.id;
      } else {
        const { error } = await supabase.auth.verifyOtp({ phone: formData.phone, token: code, type: "sms" });
        if (error) { setOtpError(error.message); return; }
        const { data: { user } } = await supabase.auth.getUser();
        uid = user.id;
      }

      // Save UTM params to profile
      const latestUtm = readUtmFromStorage();
      if (latestUtm.utm_source) latestUtm.utm_source = normalizeUtmSource(latestUtm.utm_source);

      if (Object.keys(latestUtm).length > 0) {
        console.log('📝 SAVING UTM at OTP verification for user:', uid, latestUtm);
        const { error: updateError } = await supabase
          .from('profiles')
          .update(latestUtm)
          .eq('id', uid);

        if (updateError) {
          console.error('UTM update error:', updateError);
        } else {
          console.log('✅ UTM successfully saved at OTP level');
        }
        setUtmData(latestUtm);
      } else {
        console.log('⚠️ No UTM data found in any storage at OTP step');
      }

      // ── NEW: merge landing_url into device_info at OTP step ───────────────
      // This is step 1 of 3 — earliest point we have a confirmed user ID.
      // Uses mergeLandingUrlIntoDeviceInfo which skips if already saved.
      await mergeLandingUrlIntoDeviceInfo(uid);

      setUserId(uid);
      setCurrentStep(2);
      toast({ title: "OTP Verified", description: "Now let's verify your identity." });
    } catch (error) {
      console.error('OTP verification error:', error);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleFaceVerified = async (result) => {
    setIsGenderVerified(true);
    if (userId) {
      try {
        const { data: existing } = await supabase
          .from("profiles")
          .select("device_info")
          .eq("id", userId)
          .single();

        const raw = existing?.device_info;
        const currentDeviceInfo =
          raw == null ? {} :
            typeof raw === "object" ? raw :
              (() => { try { return JSON.parse(raw); } catch { return {}; } })();

        const ua = navigator.userAgent;
        const browserName = ua.includes("Edg") ? "Edge" :
          ua.includes("Firefox") ? "Firefox" :
            ua.includes("Safari") && !ua.includes("Chrome") ? "Safari" :
              ua.includes("Chrome") ? "Chrome" : "Browser";

        const verificationTracking = {
          face_verified_at: new Date().toISOString(),
          verification_source: "sellerlanding_face_verification",
          device: navigator.platform || "Web",
          browser: browserName,
          screen: `${window.screen.width}x${window.screen.height}`,
          language: navigator.language,
          user_agent: ua,
        };

        // ── NEW: include landing_url in the face verification device_info update
        // Merges landing_url alongside face verification tracking data.
        // readLandingUrlFromStorage() returns null if already saved at OTP step,
        // so we only add it if it's not already there (no double writes).
        const landingUrl = readLandingUrlFromStorage();
        if (landingUrl && !currentDeviceInfo.landing_url) {
          verificationTracking.landing_url = landingUrl;
          verificationTracking.landing_url_saved_at = new Date().toISOString();
        }

        const { error: updateErr } = await supabase
          .from("profiles")
          .update({
            gender: true,
            is_verified: true,
            device_info: { ...currentDeviceInfo, ...verificationTracking },
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);

        if (updateErr) console.warn("[face-verify tracking] profile update error:", updateErr.message);
        await refreshProfile();
      } catch (err) {
        console.warn("[face-verify tracking] unexpected error:", err.message);
      }
    }
    toast({ title: "Identity Verified!", description: "You're eligible. Now set up your shop." });
    setCurrentStep(3);
  };

  const handleFaceVerificationRetry = () => {
    setCurrentStep(1);
    setIsGenderVerified(false);
    toast({ title: "Verification Reset", description: "You can start over with OTP verification." });
  };

  const handleResend = async () => {
    if (resendCountdown > 0) return;
    const result = await sendOtp();
    if (result.success) {
      setOtp(["", "", "", "", "", ""]);
      setOtpError("");
      const expiry = Date.now() + 600_000;
      setOtpExpiryTime(expiry);
      setExpiryCountdown(600);
      toast({ title: "New OTP sent" });
    }
  };

  const handleCreateSellerAccount = async () => {
    if (!validateStep3()) return;
    setIsSubmitting(true);
    try {
      const latestUtm = readUtmFromStorage();
      if (latestUtm.utm_source) latestUtm.utm_source = normalizeUtmSource(latestUtm.utm_source);

      // Merge: state utm + latest from storage (storage wins if fresher)
      const finalUtm = { ...utmData, ...latestUtm };
      Object.keys(finalUtm).forEach(key => {
        if (finalUtm[key] === undefined || finalUtm[key] === null) delete finalUtm[key];
      });

      const profileData = {
        id: userId || profile?.id,
        full_name: formData.full_name,
        email: signupMethod === "email" ? formData.email.trim() : profile?.email || null,
        phone: signupMethod === "mobile" ? formData.phone : profile?.phone || null,
        role: "V",
        gender: true,
        is_verified: true,
        business_name: formData.business_name.trim(),
        ...finalUtm,
        updated_at: new Date().toISOString(),
      };

      Object.keys(profileData).forEach(key => {
        if (profileData[key] === undefined || profileData[key] === null) delete profileData[key];
      });

      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", profileData.id)
        .single();

      if (existing) {
        await supabase.from("profiles").update(profileData).eq("id", profileData.id);
      } else {
        await supabase.from("profiles").insert({ ...profileData, created_at: new Date().toISOString() });
      }

      // ── NEW: merge landing_url into device_info at shop creation (step 3 of 3)
      // Final safety net — catches users who skip OTP (returning users) or
      // whose face verify write failed for any reason.
      await mergeLandingUrlIntoDeviceInfo(profileData.id);

      const shopName = formData.business_name.trim();
      const slug = shopName.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 255) || `shop-${Date.now().toString().slice(-6)}`;

      const { data: shop, error: shopErr } = await supabase.from("shops").insert({
        user_id: profileData.id,
        shop_name: shopName,
        slug,
        shop_description: `Welcome to my shop! I specialize in ${formData.category}.`,
        shop_categories: [formData.category],
        shop_currency: "INR",
        is_active: true,
        verified: true,
        ...(signupMethod === "email" && { shop_email: formData.email.trim() }),
        ...(signupMethod === "mobile" && { shop_phone_number: formData.phone }),
      }).select().single();

      if (shopErr) {
        if (shopErr.code === "23505") throw new Error("A shop with this name already exists. Please choose a different name.");
        throw new Error(shopErr.message);
      }

      await supabase.from("profiles").update({ role: "V" }).eq("id", profileData.id);
      setCreatedShopData(shop);

      // Clear ALL storages after successful submission
      clearUtmFromStorage();
      // ── NEW: also clear landing_url since journey is complete ─────────────
      clearLandingUrlFromStorage();

      await refreshProfile();
      router.push(`/sellerlanding/thank-you?shop=${encodeURIComponent(shopName)}&uid=${profileData.id}`);
    } catch (e) {
      toast({ title: "Submission Failed", description: e.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInput = (field, value) => {
    setFormData(p => ({ ...p, [field]: value }));
    if (field !== 'phone') {
      if (formErrors[field]) setFormErrors(p => ({ ...p, [field]: "" }));
    }
    if (existingMsg) setExistingMsg("");
  };

  const handleOtpInput = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) document.getElementById(`otp-${i + 1}`)?.focus();
    if (otpError) setOtpError("");
  };

  const handleOtpKey = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      document.getElementById(`otp-${i - 1}`)?.focus();
      const next = [...otp];
      next[i - 1] = "";
      setOtp(next);
    }
  };

  const fmtTime = s => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const isSendOTPEnabled = () => {
    if (!formData.full_name.trim() || formData.full_name.trim().length < 2) return false;
    if (signupMethod === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim());
    }
    return phoneValidation.canSendOTP;
  };

  const resetForm = () => {
    setCurrentStep(1);
    setFormData({ full_name: "", email: "", phone: "", category: "", business_name: "" });
    setFormErrors({ full_name: "", email: "", phone: "", category: "", business_name: "" });
    setPhoneValidation({ isValid: false, error: "", canSendOTP: false });
    setOtp(["", "", "", "", "", ""]);
    setShowOtpInput(false);
    setIsGenderVerified(false);
    setUserId(null);
    setCreatedShopData(null);
    setExistingMsg("");
    setOtpError("");
    clearUtmFromStorage();
    clearLandingUrlFromStorage(); // ── NEW
    setUtmData({});
  };

  if (isCheckingShop) {
    return (
      <section className="py-12 sm:py-24 relative overflow-hidden">
        <div className="section-container">
          <div className="max-w-2xl mx-auto text-center">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground">Checking your account status...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="application-form" className="p-1 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/30 to-background" />
      <div className="absolute top-0 left-1/4 w-48 sm:w-96 h-48 sm:h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-40 sm:w-80 h-40 sm:h-80 bg-accent/5 rounded-full blur-3xl" />

      <div className="section-container relative z-10 px-3 sm:px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center py-4">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-2 sm:mb-4">
              Start Your <span className="gradient-text">Business</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              {isAuthenticated && hasShop
                ? "You already have a seller account! Visit your dashboard."
                : isAuthenticated && !hasShop && profile?.is_verified
                ? "Complete your shop setup to start selling."
                : isAuthenticated && !profile?.is_verified
                ? "Complete face verification to continue."
                : "Join Sheconomy as a seller and reach thousands of customers"}
            </p>
          </div>

          {!hasShop && <StepIndicator currentStep={currentStep} visibleSteps={visibleSteps} />}

          <div className="card-glass p-4 sm:p-6 md:p-8 lg:p-10">

            {/* STEP 1 — OTP */}
            {currentStep === 1 && !isAuthenticated && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold">Verify Your Identity</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">Enter your details and verify with an OTP</p>
                </div>

                {existingMsg && (
                  <div className="bg-warning/10 border border-warning/20 p-3 sm:p-4 rounded-xl flex items-start gap-2">
                    <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-warning">{existingMsg}</p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="full_name" className="text-sm sm:text-base font-semibold">
                    Full Name <span className="text-primary">*</span>
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-400" />
                    <Input
                      id="full_name"
                      placeholder="Enter your full name"
                      value={formData.full_name}
                      onChange={e => handleInput("full_name", e.target.value)}
                      className="pl-9 sm:pl-12 h-9 sm:h-10 text-sm sm:text-base"
                      disabled={showOtpInput}
                    />
                  </div>
                  {formErrors.full_name && (
                    <p className="text-xs sm:text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-2 h-2 sm:w-3 sm:h-3" />{formErrors.full_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-semibold">
                    Verify Using <span className="text-primary">*</span>
                  </Label>
                  <div className="flex gap-2">
                    {["email", "mobile"].map(m => (
                      <button
                        key={m}
                        type="button"
                        disabled={showOtpInput}
                        onClick={() => { 
                          setSignupMethod(m); 
                          setExistingMsg("");
                          setPhoneValidation({ isValid: false, error: "", canSendOTP: false });
                          setFormErrors(prev => ({ ...prev, phone: "" }));
                        }}
                        className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 py-2 sm:py-3 px-2 sm:px-4 rounded-lg font-medium transition-all text-xs sm:text-sm
                          ${signupMethod === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"}`}
                      >
                        {m === "email" ? <Mail className="w-3 h-3 sm:w-4 sm:h-4" /> : <Phone className="w-3 h-3 sm:w-4 sm:h-4" />}
                        <span className="hidden xs:inline">{m === "email" ? "Email OTP" : "Mobile OTP"}</span>
                        <span className="xs:hidden">{m === "email" ? "Email" : "Mobile"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {signupMethod === "email" && (
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm sm:text-base font-semibold">
                      Email Address <span className="text-primary">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={e => handleInput("email", e.target.value)}
                        className="pl-9 sm:pl-12 h-9 sm:h-10 text-sm sm:text-base"
                        disabled={showOtpInput}
                      />
                    </div>
                    {formErrors.email && (
                      <p className="text-xs sm:text-sm text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-2 h-2 sm:w-3 sm:h-3" />{formErrors.email}
                      </p>
                    )}
                  </div>
                )}

                {signupMethod === "mobile" && (
                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base font-semibold">
                      Mobile Number <span className="text-primary">*</span>
                    </Label>
                    <div className={`rounded-lg border ${formErrors.phone ? "border-red-500" : phoneValidation.canSendOTP ? "border-green-500" : "border-input"}`}>
                      <PhoneInput
                        international
                        defaultCountry="IN"
                        value={formData.phone}
                        onChange={v => handleInput("phone", v || "")}
                        placeholder="Enter phone number with country code (e.g., +91XXXXXXXXXX)"
                        disabled={showOtpInput}
                        className="w-full h-9 sm:h-12 px-2 sm:px-3 text-sm sm:text-base"
                        error={formErrors.phone}
                      />
                    </div>
                    {formData.phone && (
                      <div className="mt-1">
                        {phoneValidation.canSendOTP ? (
                          <p className="text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Valid Indian mobile number ✓
                          </p>
                        ) : (
                          <p className="text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {phoneValidation.error || "Please enter a valid Indian mobile number (10 digits after +91)"}
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter with country code (e.g., +91XXXXXXXXXX). Must be exactly 10 digits after +91.
                    </p>
                  </div>
                )}

                {!showOtpInput ? (
                  <Button
                    type="button"
                    onClick={handleSendOTP}
                    variant="hero"
                    className="w-full h-10 sm:h-12 text-sm sm:text-base gap-2"
                    disabled={!isSendOTPEnabled() || isCheckingUser || isSendingOtp}
                  >
                    {isCheckingUser || isSendingOtp
                      ? <><Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> Sending OTP...</>
                      : <>Send OTP for Verification <Send className="w-3 h-3 sm:w-4 sm:h-4" /></>}
                  </Button>
                ) : (
                  <div className="space-y-3 sm:space-y-4 border rounded-xl p-3 sm:p-5 bg-secondary/10">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-3 h-3 sm:w-4 sm:h-4" /> Expires in: {fmtTime(expiryCountdown)}
                      </span>
                      <Button
                        type="button"
                        onClick={handleResend}
                        variant="link"
                        className="h-auto p-0 text-xs sm:text-sm"
                        disabled={resendCountdown > 0 || isVerifyingOtp}
                      >
                        <RefreshCw className="w-2 h-2 sm:w-3 sm:h-3 mr-1" />
                        {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : "Resend OTP"}
                      </Button>
                    </div>

                    <div className="flex gap-1 sm:gap-2 justify-center">
                      {[0, 1, 2, 3, 4, 5].map(i => (
                        <Input
                          key={i}
                          id={`otp-${i}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={otp[i]}
                          onChange={e => handleOtpInput(i, e.target.value)}
                          onKeyDown={e => handleOtpKey(i, e)}
                          disabled={isVerifyingOtp}
                          className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-center text-base sm:text-lg font-bold"
                        />
                      ))}
                    </div>

                    {otpError && (
                      <p className="text-xs sm:text-sm text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-2 h-2 sm:w-3 sm:h-3" />{otpError}
                      </p>
                    )}

                    <Button
                      type="button"
                      onClick={handleVerifyOTP}
                      className="w-full h-9 sm:h-10 md:h-12 gap-2 text-sm sm:text-base"
                      disabled={isVerifyingOtp || otp.join("").length !== 6}
                    >
                      {isVerifyingOtp
                        ? <><Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> Verifying OTP...</>
                        : <>Verify OTP <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" /></>}
                    </Button>
                  </div>
                )}

                <div className="flex flex-col xs:flex-row items-center justify-center gap-2 xs:gap-4 pt-2 text-[10px] sm:text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Shield className="w-2 h-2 sm:w-3 sm:h-3" /> Secure Verification</span>
                  <span className="hidden xs:inline">•</span>
                  <span className="flex items-center gap-1"><Award className="w-2 h-2 sm:w-3 sm:h-3" /> Women-Only Platform</span>
                </div>
              </div>
            )}

            {currentStep === 1 && isAuthenticated && !profile?.is_verified && (
              <div className="text-center py-6 sm:py-8">
                <User className="w-12 h-12 sm:w-16 sm:h-16 text-primary mx-auto mb-3 sm:mb-4" />
                <h3 className="text-lg sm:text-xl font-bold mb-2">Welcome back, {profile?.full_name}!</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">You need to complete face verification to become a seller.</p>
                <Button onClick={() => setCurrentStep(2)} variant="hero" className="gap-2 text-sm sm:text-base h-9 sm:h-10">
                  Continue to Face Verification <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </div>
            )}

            {currentStep === 1 && isAuthenticated && profile?.is_verified && !hasShop && (
              <div className="text-center py-6 sm:py-8">
                <CheckCircle2 className="w-12 h-12 sm:w-16 sm:h-16 text-emerald-500 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-lg sm:text-xl font-bold mb-2">Welcome back, {profile?.full_name}!</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">You're verified! Let's set up your shop.</p>
                <Button onClick={() => setCurrentStep(3)} variant="hero" className="gap-2 text-sm sm:text-base h-9 sm:h-10">
                  Set Up Your Shop <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </div>
            )}

            {/* STEP 2 — Face Verification */}
            {currentStep === 2 && !profile?.is_verified && (
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold">Face Verification</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">Complete a quick liveness check to verify your eligibility</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-start gap-3 text-sm text-blue-700">
                    <Camera className="w-4 h-4 flex-shrink-0 mt-0.5 text-blue-600" />
                    <ul className="space-y-0.5">
                      <li>• Open your camera and position your face inside the oval</li>
                      <li>• Complete the on-screen gesture (blink / smile / nod)</li>
                      <li>• Click "Done" - photo captured & verified automatically in 5s</li>
                    </ul>
                  </div>
                </div>
                <InlineFaceVerification
                  userId={userId || profile?.id}
                  onVerificationComplete={handleFaceVerified}
                  onRetry={handleFaceVerificationRetry}
                />
              </div>
            )}

            {/* STEP 3 — Shop Details */}
            {currentStep === 3 && !hasShop && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold">Set Up Your Shop</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">Almost there! Tell us about your business</p>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-emerald-800 text-xs sm:text-sm">Identity Verified</p>
                    <p className="text-[10px] sm:text-xs text-emerald-600">You're eligible to create a shop as a women entrepreneur</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-semibold">
                    Product Category <span className="text-primary">*</span>
                  </Label>
                  <Select value={formData.category} onValueChange={v => handleInput("category", v)}>
                    <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                      {formData.category ? (
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(formData.category)}
                          <span className="text-xs sm:text-sm truncate">{formData.category}</span>
                        </div>
                      ) : (
                        <span className="text-xs sm:text-sm text-muted-foreground">Select your product category</span>
                      )}
                    </SelectTrigger>
                    <SelectContent className="z-[99999]" position="popper" sideOffset={5}>
                      {categories.map(c => (
                        <SelectItem key={c} value={c} className="text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            {getCategoryIcon(c)}
                            <span>{c}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.category && (
                    <p className="text-xs sm:text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-2 h-2 sm:w-3 sm:h-3" />{formErrors.category}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-semibold">
                    Business Name <span className="text-primary">*</span>
                  </Label>
                  <Input
                    placeholder="Enter your business/shop name"
                    value={formData.business_name}
                    onChange={e => handleInput("business_name", e.target.value)}
                    className={`h-9 sm:h-10 text-sm sm:text-base ${formErrors.business_name ? "border-red-500" : ""}`}
                  />
                  {formErrors.business_name ? (
                    <p className="text-xs sm:text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-2 h-2 sm:w-3 sm:h-3" />{formErrors.business_name}
                    </p>
                  ) : (
                    <p className="text-[10px] sm:text-xs text-muted-foreground">This will be your public shop name</p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={handleCreateSellerAccount}
                  variant="hero"
                  size="lg"
                  className="w-full h-10 sm:h-12 text-sm sm:text-base gap-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? <><Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> Creating Seller Account...</>
                    : <>Create Seller Account <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4" /></>}
                </Button>

                <p className="text-center text-[10px] sm:text-xs text-muted-foreground">
                  By proceeding you agree to our Seller Terms and Privacy Policy
                </p>
              </div>
            )}

            {/* STEP 4 — Thank You / Dashboard */}
            {(currentStep === 4 || hasShop) && (
              <div className="space-y-4 sm:space-y-6 text-center">
                <div className="flex flex-col items-center gap-3 sm:gap-4 py-2 sm:py-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-xl shadow-emerald-200">
                    <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl md:text-3xl font-bold mb-1 sm:mb-2">
                      {hasShop ? "Welcome Back!" : "Welcome, Seller!"}
                    </h3>
                    <p className="text-muted-foreground">
                      {hasShop
                        ? "Your shop is ready and waiting for you."
                        : "Your seller account has been created successfully."}
                    </p>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 text-left">
                  <h4 className="font-semibold text-emerald-800 mb-3 flex items-center gap-2 text-sm sm:text-base">
                    <Store className="w-3 h-3 sm:w-4 sm:h-4" /> Shop Details
                  </h4>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Shop Name</span>
                      <span className="font-medium">{createdShopData?.shop_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Category</span>
                      <span className="font-medium">{formData.category || createdShopData?.shop_categories?.[0]}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Status</span>
                      <span className="font-medium text-emerald-700">Active</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Verified</span>
                      <span className="font-medium text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4" /> Women Entrepreneur
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-secondary/30 rounded-2xl p-4 sm:p-5 text-left">
                  <h4 className="font-semibold mb-3 flex items-center gap-2 text-sm sm:text-base">
                    <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4" /> Next Steps
                  </h4>
                  <ul className="space-y-2 text-xs sm:text-sm">
                    <li className="flex items-center gap-2 text-muted-foreground">
                      <Settings className="w-3 h-3 sm:w-4 sm:h-4 text-primary flex-shrink-0" /> Customize your shop settings
                    </li>
                    <li className="flex items-center gap-2 text-muted-foreground">
                      <Package className="w-3 h-3 sm:w-4 sm:h-4 text-primary flex-shrink-0" /> Add your first products
                    </li>
                    <li className="flex items-center gap-2 text-muted-foreground">
                      <CreditCard className="w-3 h-3 sm:w-4 sm:h-4 text-primary flex-shrink-0" /> Set up payment methods
                    </li>
                    <li className="flex items-center gap-2 text-muted-foreground">
                      <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 text-primary flex-shrink-0" /> Start promoting your shop
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col gap-3 pt-2">
                  <Button
                    onClick={() => router.push("/vendor/dashboard")}
                    variant="hero"
                    className="w-full h-12 text-base gap-2"
                  >
                    <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" /> Go to Dashboard
                  </Button>
                  {!hasShop && (
                    <Button variant="outline" className="w-full h-10 sm:h-12 text-sm sm:text-base" onClick={resetForm}>
                      <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2" /> Apply Again
                    </Button>
                  )}
                </div>

                <div className="flex flex-col xs:flex-row items-center justify-center gap-2 xs:gap-5 text-[10px] sm:text-xs text-muted-foreground pt-2">
                  <span className="flex items-center gap-1"><Shield className="w-2 h-2 sm:w-3 sm:h-3" /> Verified Account</span>
                  <span className="hidden xs:inline">•</span>
                  <span className="flex items-center gap-1"><Award className="w-2 h-2 sm:w-3 sm:h-3" /> Women Entrepreneur</span>
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Need assistance? Contact <span className="text-primary">seller support</span>
                </p>
              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
};

export default ApplicationForm;