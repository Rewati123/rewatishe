"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { flushSync } from "react-dom";
import {
  X,
  Camera,
  Shield,
  AlertCircle,
  Info,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/useMediaQuery";
import LivenessDetection from "./gender-verification/LivenessDetection";
import ChallengeInterface from "./gender-verification/ChallengeInterface";
import VerificationResult from "./gender-verification/VerificationResult";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function GenderVerificationModal({
  isOpen,
  onClose,
  userId,
  onVerificationComplete,
}) {
  const { toast } = useToast();
  const livenessDetectionRef = useRef(null);
  const currentChallengeRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const modalRef = useRef(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [capturedImage, setCapturedImage] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [step, setStep] = useState("instructions");

  // Liveness detection states
  const [currentChallenge, setCurrentChallenge] = useState(null);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [challengeProgress, setChallengeProgress] = useState(0);
  const [faceDetected, setFaceDetected] = useState(false);
  const [challengeTimeLeft, setChallengeTimeLeft] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [completedChallenges, setCompletedChallenges] = useState([]);

  // Anti-spoofing checks
  const [antiSpoofingChecks, setAntiSpoofingChecks] = useState({
    realTimeMovement: false,
    blinkDetection: false,
    faceDepthVariation: false,
    continuousTracking: false,
    gestureCompleted: false,
    environmentCheck: false,
  });

  // Device error handling
  const [deviceError, setDeviceError] = useState(null);
  const [deviceAvailable, setDeviceAvailable] = useState(null);

  // Close modal when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Reset all states when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      resetAllStates();
    } else {
      cleanupCamera();
    }
  }, [isOpen]);

  // Cleanup camera when component unmounts or modal closes
  useEffect(() => {
    return () => {
      cleanupCamera();
      document.body.style.overflow = "unset";
    };
  }, []);

  // Track capturedImage state changes
  useEffect(() => {
    if (capturedImage) {
      console.log("📸 CAPTURED IMAGE STATE UPDATED:", {
        hasImage: !!capturedImage,
        imageSize: capturedImage.length,
        imageType: capturedImage.split(";")[0],
        currentStep: step,
        timestamp: new Date().toISOString(),
      });
    }
  }, [capturedImage]);

  // Track step changes and scroll to top
  useEffect(() => {
    console.log("🔄 STEP CHANGED:", {
      newStep: step,
      hasCapturedImage: !!capturedImage,
      hasVerificationResult: !!verificationResult,
      timestamp: new Date().toISOString(),
    });

    // Scroll to top when step changes
    if (scrollAreaRef.current) {
      const scrollArea = scrollAreaRef.current;
      const viewport = scrollArea.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (viewport) {
        viewport.scrollTop = 0;
      }
    }
  }, [step]);

  const resetAllStates = () => {
    setCurrentChallenge(null);
    setChallengeCompleted(false);
    setChallengeProgress(0);
    setFaceDetected(false);
    setChallengeTimeLeft(0);
    setError("");
    setCapturedImage(null);
    setVerificationResult(null);
    setCompletedChallenges([]);
    setFailedAttempts(0);
    setAntiSpoofingChecks({
      realTimeMovement: false,
      blinkDetection: false,
      faceDepthVariation: false,
      continuousTracking: false,
      gestureCompleted: false,
      environmentCheck: false,
    });
    setDeviceError(null);
    setDeviceAvailable(null);
  };

  // Cleanup camera function to stop all camera access
  const cleanupCamera = () => {
    if (livenessDetectionRef.current && livenessDetectionRef.current.cleanup) {
      livenessDetectionRef.current.cleanup();
    }
  };

  const handleDeviceError = (error) => {
    setDeviceError(error);
    setDeviceAvailable(false);
    setError(error);
  };

  const handleStartLiveness = () => {
    if (deviceAvailable === false) {
      setError(
        deviceError ||
          "Camera device not available. Please check your camera and try again."
      );
      return;
    }

    setError("");
    try {
      if (livenessDetectionRef.current && livenessDetectionRef.current.start) {
        livenessDetectionRef.current.start().then((started) => {
          if (started) {
            setDeviceAvailable(true);
            setStep("liveness");
            setCurrentChallenge(null);
          } else {
            setDeviceAvailable(false);
            const msg =
              "Camera access denied. Please allow camera permissions to continue.";
            setError(msg);
            setDeviceError(msg);
          }
        });
      } else {
        setStep("liveness");
        setCurrentChallenge(null);
      }
    } catch (e) {
      const msg = "Failed to start camera: " + (e?.message || e);
      setDeviceAvailable(false);
      setDeviceError(msg);
      setError(msg);
    }
  };

  const handleFaceDetected = (detected) => {
    setFaceDetected(detected);
  };

  const handleStartChallenge = (challenge) => {
    if (!challenge) return;

    console.log(
      "Setting new challenge in modal:",
      challenge.id,
      "at timestamp:",
      Date.now()
    );

    flushSync(() => {
      setCurrentChallenge({
        ...challenge,
        startTime: Date.now(),
      });
      setChallengeTimeLeft(challenge.duration / 1000);
      setChallengeProgress(0);
      setError("");
    });

    currentChallengeRef.current = {
      ...challenge,
      startTime: Date.now(),
    };

    console.log(
      "Challenge state updated, currentChallenge should be:",
      challenge.id
    );

    const countdownInterval = setInterval(() => {
      setChallengeTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleProgressUpdate = (progress) => {
    setChallengeProgress(progress);
  };

  const handleChallengeComplete = (capturedFrame = null) => {
    console.log("🎯 MODAL - handleChallengeComplete CALLED:", {
      hasCapturedFrame: !!capturedFrame,
      frameSize: capturedFrame?.length,
      hasCurrentChallenge: !!currentChallenge,
      currentChallengeId: currentChallenge?.id,
      hasCurrentChallengeRef: !!currentChallengeRef.current,
      currentChallengeRefId: currentChallengeRef.current?.id,
      completedChallengesLength: completedChallenges.length,
      timestamp: new Date().toISOString(),
    });

    const challengeToComplete = currentChallenge || currentChallengeRef.current;

    if (!challengeToComplete) {
      console.warn(
        "❌ MODAL - No current challenge (state or ref), exiting handleChallengeComplete"
      );
      return;
    }

    if (completedChallenges.includes(challengeToComplete.id)) {
      console.warn(
        "❌ MODAL - Challenge already completed, ignoring duplicate:",
        {
          challengeId: challengeToComplete.id,
          completedChallenges,
          timestamp: new Date().toISOString(),
        }
      );
      return;
    }

    const newCompletedChallenges = [
      ...completedChallenges,
      challengeToComplete.id,
    ];
    setCompletedChallenges(newCompletedChallenges);
    setChallengeCompleted(true);
    setChallengeProgress(100);

    setAntiSpoofingChecks((prev) => ({
      ...prev,
      gestureCompleted: true,
      realTimeMovement: true,
      continuousTracking: true,
    }));

    console.log(
      `✅ Challenge '${challengeToComplete.id}' completed successfully! Total completed: ${newCompletedChallenges.length}/1`
    );

    if (capturedFrame) {
      console.log("🎯 CHALLENGE COMPLETE - FRAME RECEIVED:", {
        challengeId: challengeToComplete.id,
        frameSize: capturedFrame.length,
        frameType: capturedFrame.split(";")[0],
        timestamp: new Date().toISOString(),
        hasFrame: !!capturedFrame,
        completedChallenges: newCompletedChallenges.length,
      });
    } else {
      console.warn("⚠️ CHALLENGE COMPLETE - NO FRAME RECEIVED:", {
        challengeId: challengeToComplete.id,
        timestamp: new Date().toISOString(),
        completedChallenges: newCompletedChallenges.length,
      });
    }

    if (newCompletedChallenges.length >= 1) {
      console.log(
        "🎉 Liveness challenge completed! Proceeding to image capture..."
      );

      if (capturedFrame) {
        setCapturedImage(capturedFrame);
        setStep("capturing");
        console.log("✅ FRAME SET FOR VERIFICATION:", {
          frameSize: capturedFrame.length,
          step: "capturing",
          timestamp: new Date().toISOString(),
          nextAction: "proceeding to verification step",
        });
      } else {
        setTimeout(() => {
          proceedToCapture();
        }, 2000);
      }
    }
  };

  const handleChallengeFail = (reason) => {
    setError(reason);
    const newFailedAttempts = failedAttempts + 1;
    setFailedAttempts(newFailedAttempts);

    console.log(`Challenge failed: ${reason}. Attempt ${newFailedAttempts}/3`);

    if (newFailedAttempts >= 3) {
      setError(
        "Maximum attempts reached. Verification failed. Please refresh and try again."
      );
      console.log("❌ Maximum attempts reached for liveness detection");

      setTimeout(() => {
        onClose();
      }, 3000);
      return;
    }

    setCurrentChallenge(null);
    setChallengeProgress(0);

    setTimeout(() => {
      setError("");
      console.log(`Retrying... ${3 - newFailedAttempts} attempts remaining`);
    }, 2000);
  };

  const proceedToCapture = () => {
    const allChecksValid = Object.values(antiSpoofingChecks).every(
      (check) => check
    );

    if (!allChecksValid) {
      setError(
        "Security validation failed. Please complete all liveness checks."
      );
      resetAllStates();
      return;
    }

    if (!capturedImage) {
      setStep("capturing");

      let countdown = 3;
      const countdownInterval = setInterval(() => {
        if (countdown <= 0) {
          clearInterval(countdownInterval);
          captureImage();
        } else {
          setChallengeTimeLeft(countdown);
          countdown--;
        }
      }, 1000);
    } else {
      setStep("capturing");
    }
  };

  const captureImage = useCallback(() => {
    if (
      livenessDetectionRef.current &&
      livenessDetectionRef.current.captureImage
    ) {
      const imageData = livenessDetectionRef.current.captureImage();
      if (imageData) {
        setCapturedImage(imageData);
        setStep("capturing");
      }
    }
  }, []);

  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setVerificationResult(null);
    setStep("liveness");
    resetAllStates();
  };

  const handleVerificationComplete = (result) => {
    console.log("🏁 VERIFICATION COMPLETE - RESULT RECEIVED:", {
      result,
      hasResult: !!result,
      isFemale: result?.isFemale,
      confidence: result?.confidence,
      timestamp: new Date().toISOString(),
    });

    cleanupCamera();
    setVerificationResult(result);
    setStep("result");
  };

  const handleContinue = () => {
    cleanupCamera();
    onVerificationComplete(verificationResult);
    onClose();
  };

  const handleClose = () => {
    cleanupCamera();
    resetAllStates();
    onClose();
  };

  // Handle Escape key to close modal
  useEffect(() => {
    const handleEscapeKey = (event) => {
      if (event.key === "Escape" && isOpen) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen]);

  const isMobile = useIsMobile();

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] ${
        isMobile ? "p-0" : "p-4"
      }`}
      onClick={handleClose} // Close when clicking backdrop
    >
      <div
        ref={modalRef}
        className={`bg-white ${
          isMobile
            ? "w-full h-full rounded-none"
            : "rounded-xl w-full max-w-4xl"
        } ${isMobile ? "max-h-screen" : "max-h-[90vh]"} flex flex-col`}
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
      >
        {/* Header - Fixed */}
        <div
          className={`flex items-center justify-between ${
            isMobile ? "p-4" : "p-6"
          } border-b flex-shrink-0`}
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center">
              <Shield className="w-5 h-5 text-brand" />
            </div>
            <div>
              <h2
                className={`${
                  isMobile ? "text-base" : "text-lg"
                } font-semibold text-gray-900`}
              >
                Human Verification
              </h2>
              <p
                className={`${isMobile ? "text-xs" : "text-sm"} text-gray-600`}
              >
                Secure identity verification
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <ScrollArea ref={scrollAreaRef} className="flex-1">
          <div className={`${isMobile ? "p-4" : "p-6"} space-y-6`}>
            {/* Device Error Warning */}
            {deviceError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-medium text-red-900 mb-2">
                      Camera Access Required
                    </h4>
                    <p className="text-sm text-red-700 mb-3">{deviceError}</p>
                    <div className="text-sm text-red-700">
                      <p className="font-medium mb-1">To fix this issue:</p>
                      <ul className="space-y-1 ml-4">
                        <li>• Refresh the page and allow camera permissions</li>
                        <li>
                          • Make sure no other applications are using your
                          camera
                        </li>
                        <li>• Check that your camera is properly connected</li>
                        <li>
                          • Try using a different browser (Chrome, Firefox,
                          Safari)
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === "instructions" && (
              <div className="space-y-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-8 h-8 text-brand" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Identity Verification Required
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                    To ensure platform security, we need to verify your identity
                    through advanced liveness detection.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-900 mb-2">
                          What to expect:
                        </h4>
                        <ul className="text-sm text-blue-700 space-y-1.5">
                          <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>
                              You'll complete 1 random liveness challenge
                            </span>
                          </li>
                          <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>
                              Follow the on-screen instructions carefully
                            </span>
                          </li>
                          <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>
                              Ensure good lighting and clear camera view
                            </span>
                          </li>
                          <li className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>The process takes about 10-30 seconds</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-yellow-900 mb-2">
                          Privacy Notice:
                        </h4>
                        <p className="text-sm text-yellow-700">
                          Your video is processed securely and deleted after
                          verification. We only store the verification result,
                          not your video.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleStartLiveness}
                  disabled={deviceAvailable === false}
                  className={`w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center space-x-2 transition-colors ${
                    deviceAvailable === false
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                      : "bg-brand text-white hover:bg-brand-600"
                  }`}
                >
                  <Camera className="w-5 h-5" />
                  <span>
                    {deviceAvailable === false
                      ? "Camera Not Available"
                      : "Start Verification"}
                  </span>
                  {deviceAvailable !== false && (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </button>
              </div>
            )}

            {step === "liveness" && (
              <div className="space-y-2">
                {/* Liveness Detection Camera */}
                <LivenessDetection
                  ref={livenessDetectionRef}
                  isActive={step === "liveness"}
                  currentChallenge={currentChallenge}
                  onFaceDetected={handleFaceDetected}
                  onChallengeComplete={handleChallengeComplete}
                  onChallengeFail={handleChallengeFail}
                  onDeviceError={handleDeviceError}
                  onProgressUpdate={handleProgressUpdate}
                />

                {/* Challenge Interface */}
                <ChallengeInterface
                  currentChallenge={currentChallenge}
                  challengeProgress={challengeProgress}
                  challengeTimeLeft={challengeTimeLeft}
                  completedChallenges={completedChallenges}
                  failedAttempts={failedAttempts}
                  faceDetected={faceDetected}
                  error={error}
                  onStartChallenge={handleStartChallenge}
                  antiSpoofingChecks={antiSpoofingChecks}
                />
              </div>
            )}

            {(step === "capturing" ||
              step === "verifying" ||
              step === "result") && (
              <VerificationResult
                step={step}
                capturedImage={capturedImage}
                verificationResult={verificationResult}
                isLoading={isLoading}
                onVerify={handleVerificationComplete}
                onRetake={handleRetakePhoto}
                onComplete={handleContinue}
                userId={userId}
                autoVerify={true}
              />
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
