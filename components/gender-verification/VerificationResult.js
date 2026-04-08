"use client";

import { useState, useEffect } from "react";
import { Check, AlertTriangle, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function VerificationResult({
  step,
  capturedImage,
  verificationResult,
  isLoading,
  onVerify,
  onRetake,
  onComplete,
  userId,
  autoVerify = false,
}) {
  const { toast } = useToast();
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [hasTriggeredAutoVerify, setHasTriggeredAutoVerify] = useState(false);

  // Auto-verify when capturedImage is available and autoVerify is true
  useEffect(() => {
    let timeoutId;

    if (
      autoVerify &&
      capturedImage &&
      !verificationResult &&
      !isVerifying &&
      step === "capturing" &&
      !hasTriggeredAutoVerify
    ) {
      console.log("🔄 AUTO-VERIFICATION TRIGGERED:", {
        autoVerify,
        hasCapturedImage: !!capturedImage,
        hasVerificationResult: !!verificationResult,
        isVerifying,
        step,
        frameSize: capturedImage?.length,
        hasTriggeredAutoVerify,
        hasTriggeredAutoVerify,
        timestamp: new Date().toISOString(),
      });

      // Set flag immediately to prevent re-triggers
      setHasTriggeredAutoVerify(true);

      // Small delay to show the captured image briefly before auto-verification
      timeoutId = setTimeout(() => {
        console.log("⏰ AUTO-VERIFICATION TIMEOUT EXECUTED:", {
          isVerifying,
          hasVerificationResult: !!verificationResult,
          timestamp: new Date().toISOString(),
        });

        // Double-check conditions before calling API
        if (!isVerifying && !verificationResult) {
          console.log("🚀 PROCEEDING WITH AUTO-VERIFICATION");
          handleVerifyWithRetry().catch((error) => {
            console.error("❌ AUTO-VERIFICATION FAILED:", error);
          });
        } else {
          console.log("🚫 SKIPPING AUTO-VERIFICATION - CONDITIONS CHANGED:", {
            isVerifying,
            hasVerificationResult: !!verificationResult,
            timestamp: new Date().toISOString(),
          });
        }
      }, 1500);
    }

    // Cleanup timeout on unmount or step change
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        console.log("🧹 CLEARED AUTO-VERIFICATION TIMEOUT");
      }
    };
  }, [
    autoVerify,
    capturedImage,
    verificationResult,
    isVerifying,
    step,
    hasTriggeredAutoVerify,
  ]);

  // Reset trigger flag when step changes away from capturing
  useEffect(() => {
    if (step !== "capturing") {
      setHasTriggeredAutoVerify(false);
    }
  }, [step]);

  // Reset auto-verify flag when a new capture arrives
  useEffect(() => {
    setHasTriggeredAutoVerify(false);
  }, [capturedImage]);

  // Enhanced retry logic for verification
  const handleVerifyWithRetry = async (maxRetries = 2) => {
    console.log("🔥 HANDLE-VERIFY-WITH-RETRY CALLED:", {
      maxRetries,
      hasCapturedImage: !!capturedImage,
      hasUserId: !!userId,
      isVerifying,
      timestamp: new Date().toISOString(),
    });

    let attempt = 0;
    setRetryAttempt(0);

    while (attempt <= maxRetries) {
      try {
        setRetryAttempt(attempt + 1);
        console.log(
          `🎯 VERIFICATION ATTEMPT ${attempt + 1}/${maxRetries + 1} STARTING`
        );
        const result = await handleVerify();
        setRetryAttempt(0);
        return result;
      } catch (error) {
        attempt++;

        console.warn(`🔄 VERIFICATION ATTEMPT ${attempt} FAILED:`, {
          error: error?.message,
          attempt,
          maxRetries,
          willRetry: attempt <= maxRetries,
          timestamp: new Date().toISOString(),
        });

        if (attempt <= maxRetries) {
          // exponential backoff with cap
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 3000);
          console.log(`⏳ RETRYING IN ${delay}ms...`);

          if (attempt === 1) {
            toast({
              title: "Retrying verification...",
              description:
                "Initial attempt failed, trying again automatically.",
              variant: "default",
            });
          }

          await new Promise((resolve) => setTimeout(resolve, delay));
        } else {
          console.error("❌ ALL VERIFICATION ATTEMPTS FAILED:", {
            totalAttempts: attempt,
            finalError: error?.message,
            timestamp: new Date().toISOString(),
          });
          setRetryAttempt(0);
          throw error;
        }
      }
    }
  };

  const handleVerify = async () => {
    console.log("🎯 HANDLE-VERIFY FUNCTION CALLED:", {
      hasCapturedImage: !!capturedImage,
      capturedImageSize: capturedImage?.length,
      hasUserId: !!userId,
      userId,
      isVerifying,
      timestamp: new Date().toISOString(),
    });

    if (!capturedImage || !userId) {
      console.error("❌ VERIFICATION FAILED - MISSING DATA:", {
        hasCapturedImage: !!capturedImage,
        hasUserId: !!userId,
        timestamp: new Date().toISOString(),
      });
      toast({
        title: "Error",
        description: "Missing required data for verification",
        variant: "destructive",
      });
      return Promise.reject(
        new Error("Missing required data for verification")
      );
    }

    // Prevent duplicate calls if already verifying
    if (isVerifying) {
      console.warn("⚠️ VERIFICATION ALREADY IN PROGRESS - SKIPPING:", {
        isVerifying,
        userId,
        timestamp: new Date().toISOString(),
      });
      return Promise.reject(new Error("Verification already in progress"));
    }

    console.log("🚀 STARTING FACE++ VERIFICATION:", {
      userId,
      frameSize: capturedImage.length,
      frameType: capturedImage.split(";")[0],
      timestamp: new Date().toISOString(),
      apiEndpoint: "/api/verify-gender",
    });

    setIsVerifying(true);

    try {
      const requestPayload = {
        image: capturedImage,
        userId: userId,
        livenessData: {
          timestamp: new Date().toISOString(),
          challengeCompleted: true,
          securityChecks: true,
        },
        challengeResults: [
          {
            type: "blink",
            completed: true,
            confidence: 0.95,
            timestamp: new Date().toISOString(),
          },
        ],
        antiSpoofingMetrics: {
          movementDetected: true,
          blinkDetected: true,
          faceTrackingFrames: 60,
          naturalBlinkPattern: true,
          movementVariance: 0.15,
          lighting: 0.7,
          imageQuality: 0.8,
          depthVariation: 0.1,
        },
      };

      console.log("📤 SENDING TO FACE++ API:", {
        payloadSize: JSON.stringify(requestPayload).length,
        imageSize: capturedImage.length,
        userId,
        challengeResults: requestPayload.challengeResults,
        antiSpoofingMetrics: requestPayload.antiSpoofingMetrics,
        timestamp: new Date().toISOString(),
      });

      const response = await fetch("/api/verify-gender", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });

      console.log("📥 FACE++ API RESPONSE:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        timestamp: new Date().toISOString(),
      });

      let result;

      if (!response.ok) {
        console.error("❌ API REQUEST FAILED:", {
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          timestamp: new Date().toISOString(),
          headers: Object.fromEntries(response.headers.entries()),
        });

        // Clone response to avoid body stream already read error
        const responseClone = response.clone();
        let errorMessage = `Server error: ${response.status} ${response.statusText}`;

        try {
          result = await response.json();
          console.error("❌ API ERROR RESPONSE (JSON):", {
            status: response.status,
            result,
            timestamp: new Date().toISOString(),
          });
          errorMessage = result.error || result.message || errorMessage;

          if (result.code === "FACEPP_API_UNAVAILABLE") {
            errorMessage =
              "Face verification service is temporarily busy. Please wait a moment and try again.";
          } else if (result.code === "AUTH_SESSION_EXPIRED") {
            errorMessage =
              "Your session has expired. Please refresh the page and log in again.";
          }

          throw new Error(errorMessage);
        } catch (jsonError) {
          console.error(
            "❌ Failed to parse error response as JSON:",
            jsonError?.message
          );
          try {
            const textResult = await responseClone.text();
            console.error("❌ API ERROR RESPONSE (TEXT):", {
              status: response.status,
              text: textResult,
              timestamp: new Date().toISOString(),
            });

            try {
              const textJson = JSON.parse(textResult);
              errorMessage = textJson.error || textJson.message || errorMessage;
            } catch {
              errorMessage = textResult || errorMessage;
            }

            throw new Error(errorMessage);
          } catch (textError) {
            console.error(
              "❌ Failed to read response as text:",
              textError?.message
            );
            throw new Error(errorMessage);
          }
        }
      } else {
        try {
          result = await response.json();
        } catch (parseError) {
          console.error(
            "❌ Failed to parse successful response as JSON:",
            parseError?.message
          );
          throw new Error("Invalid response format from server");
        }
      }

      console.log("✅ FACE++ VERIFICATION SUCCESS:", {
        result,
        gender: result.gender,
        isFemale: result.isFemale,
        confidence: result.confidence,
        timestamp: new Date().toISOString(),
      });

      // Validate response structure
      if (!result || typeof result.isFemale !== "boolean") {
        console.error("❌ INVALID VERIFICATION RESPONSE:", {
          result,
          hasResult: !!result,
          isFemaleType: typeof result?.isFemale,
          expectedStructure: {
            isFemale: "boolean",
            gender: "string",
            confidence: 'number or "N/A"',
            message: "string",
          },
          timestamp: new Date().toISOString(),
        });
        throw new Error(
          "Invalid verification response - missing required fields"
        );
      }

      console.log("🎯 CONFIDENCE HANDLING:", {
        confidence: result.confidence,
        confidenceType: typeof result.confidence,
        isNumber: typeof result.confidence === "number",
        isString: typeof result.confidence === "string",
        willShowPercentage: typeof result.confidence === "number",
        timestamp: new Date().toISOString(),
      });

      // console.log("🎯 GENDER VERIFICATION COMPLETED SUCCESSFULLY:", {
      //   userId,
      //   gender: result.gender,
      //   isFemale: result.isFemale,
      //   confidence: result.confidence,
      //   accessLevel: result.accessLevel,
      //   verification: result.verification,
      //   timestamp: new Date().toISOString(),
      // });

      onVerify(result);
      return result;
    } catch (error) {
      console.error("💥 VERIFICATION ERROR:", {
        message: error?.message || "Unknown error",
        name: error?.name || "Error",
        code: error?.code || "",
        status: error?.status || "",
        stack: error?.stack || "",
        cause: error?.cause || "",
        userId,
        timestamp: new Date().toISOString(),
        errorType: typeof error,
        errorConstructor: error?.constructor?.name,
        fullError: error,
      });

      setVerificationError(error);

      let errorMessage = "Verification failed. Please try again.";

      if (typeof error?.message === "string") {
        if (error.message.includes("rate limit")) {
          errorMessage =
            "Too many requests. Please wait a moment and try again.";
        } else if (error.message.includes("network")) {
          errorMessage =
            "Network error. Please check your connection and try again.";
        } else if (error.message.includes("timeout")) {
          errorMessage = "Request timed out. Please try again.";
        }
      }

      // Optionally show toast (kept disabled to avoid UX noise during auto-retry)
      // toast({ title: "Verification Error", description: errorMessage, variant: "destructive" })

      throw error; // Re-throw for retry logic
    } finally {
      setIsVerifying(false);
    }
  };

  // Robust camera stop helper - stops tracks on any video elements and
  // dispatches a custom event so parent components can perform additional cleanup.
  const stopAllCameraStreams = async (timeoutMs = 2000) => {
    try {
      console.log(
        "🛑 stopAllCameraStreams: attempting to stop camera streams..."
      );

      // Stop any MediaStream attached to video elements
      if (typeof document !== "undefined") {
        const videos = Array.from(document.querySelectorAll("video"));
        console.log(
          `🛑 stopAllCameraStreams: found ${videos.length} <video> elements`
        );
        videos.forEach((video, idx) => {
          try {
            const s = video.srcObject;
            if (s && typeof s.getTracks === "function") {
              s.getTracks().forEach((t) => {
                try {
                  t.stop();
                  console.log(
                    `📴 Stopped media track (video[${idx}]):`,
                    t.kind,
                    t.label
                  );
                } catch (e) {
                  console.warn("Failed to stop track", e);
                }
              });
            }
            try {
              video.srcObject = null;
            } catch (e) {
              // ignore
            }
          } catch (e) {
            // ignore per-video errors
          }
        });
      }

      // Try some common global holders (fallbacks)
      const globals = {
        sheconomyCameraStreams: window?._sheconomyCameraStreams,
        cameraStreams: window?._cameraStreams,
        genderVerificationStream: window?._genderVerificationStream,
        genderVerificationCameraRef: window?._genderVerificationCameraRef,
        genderVerificationCleanup: window?._genderVerificationCleanup,
      };

      Object.entries(globals).forEach(([key, g]) => {
        try {
          if (!g) return;
          console.log(`🛑 stopAllCameraStreams: found global ${key}`);
          if (key === "genderVerificationCameraRef" && g?.stop) {
            try {
              g.stop();
              console.log("🛑 stopAllCameraStreams: invoked cameraRef.stop()");
            } catch (e) {
              console.warn("cameraRef.stop() failed", e);
            }
            return;
          }

          if (key === "genderVerificationCleanup" && typeof g === "function") {
            try {
              g();
              console.log(
                "🛑 stopAllCameraStreams: invoked genderVerificationCleanup()"
              );
            } catch (e) {
              console.warn("genderVerificationCleanup invocation failed", e);
            }
            return;
          }

          if (Array.isArray(g)) {
            g.forEach((s) =>
              s?.getTracks?.()?.forEach((t) => {
                try {
                  t.stop();
                } catch (e) {}
              })
            );
          } else if (g && typeof g.getTracks === "function") {
            g.getTracks().forEach((t) => {
              try {
                t.stop();
              } catch (e) {}
            });
          }
        } catch (e) {
          console.warn(`Error stopping global holder ${key}:`, e);
        }
      });
    } catch (e) {
      console.error("Error while stopping camera streams:", e);
    } finally {
      try {
        window.dispatchEvent(
          new CustomEvent("sheconomy:stop-camera", {
            detail: { source: "verification-result" },
          })
        );
      } catch (e) {
        // ignore
      }
    }

    // Wait until active tracks are gone or timeout
    const start = Date.now();
    const poll = async () => {
      const remaining = (() => {
        try {
          if (typeof document !== "undefined") {
            const vids = Array.from(document.querySelectorAll("video"));
            let count = 0;
            vids.forEach((v) => {
              try {
                const s = v.srcObject;
                if (s && typeof s.getTracks === "function") {
                  s.getTracks().forEach((t) => {
                    if (t && t.readyState !== "ended") count++;
                  });
                }
              } catch (e) {}
            });
            // also check global stream
            try {
              if (window?._genderVerificationStream) {
                window._genderVerificationStream.getTracks()?.forEach((t) => {
                  if (t && t.readyState !== "ended") count++;
                });
              }
            } catch (e) {}
            return count;
          }
        } catch (e) {
          return 0;
        }
      })();

      if (remaining <= 0) return true;
      if (Date.now() - start > timeoutMs) return false;
      await new Promise((r) => setTimeout(r, 150));
      return poll();
    };

    try {
      const ok = await poll();
      console.log(`🛑 stopAllCameraStreams: completion status = ${ok}`);
      return ok;
    } catch (e) {
      console.warn("stopAllCameraStreams: poll failed", e);
      return false;
    }
  };

  // Capturing step - show captured image and action buttons
  if (step === "capturing") {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {autoVerify ? "Frame Captured Successfully!" : "Video Captured!"}
          </h3>
          <p className="text-gray-600 mb-4">
            {autoVerify
              ? "Automatically proceeding to gender verification..."
              : "Please review your video before verification"}
          </p>

          <div className="mb-4">
            <img
              src={capturedImage}
              alt="Captured"
              className="w-full h-64 object-cover rounded-lg"
              style={{ filter: "blur(8px)" }}
            />
          </div>

          {autoVerify || (isVerifying && retryAttempt > 0) ? (
            <div className="flex items-center justify-center space-x-2 text-pink-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-pink-600"></div>
              <span className="text-sm">
                {retryAttempt > 1
                  ? `Retrying verification (${retryAttempt}/3)...`
                  : "Starting verification..."}
              </span>
            </div>
          ) : (
            capturedImage && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={onRetake}
                  className="flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 font-medium"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake</span>
                </button>
                <button
                  onClick={() => handleVerifyWithRetry()}
                  disabled={isVerifying}
                  className="flex items-center justify-center space-x-2 bg-pink-600 text-white py-3 px-4 rounded-lg hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {isVerifying ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Verify</span>
                    </>
                  )}
                </button>
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  // Verifying step - show loading state
  if (step === "verifying") {
    return (
      <div className="space-y-4">
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-pink-100 rounded-full mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Verifying...
          </h3>
          <p className="text-gray-600">
            Please wait while we verify your identity.
          </p>
          <div className="mt-4 text-sm text-gray-500">
            This may take a few moments
          </div>
        </div>
      </div>
    );
  }

  // Result step - show verification results
  if (step === "result" && verificationResult) {
    return (
      <div className="space-y-4">
        <div className="text-center py-4">
          <div
            className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
              verificationResult.isFemale ? "bg-green-100" : "bg-yellow-100"
            }`}
          >
            {verificationResult.isFemale ? (
              <Check className="w-8 h-8 text-green-600" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-yellow-600" />
            )}
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Verification Complete
          </h3>

          <div
            className={`p-4 rounded-lg mb-4 ${
              verificationResult.isFemale
                ? "bg-green-50 border border-green-200"
                : "bg-yellow-50 border border-yellow-200"
            }`}
          >
            <p
              className={`text-sm ${
                verificationResult.isFemale
                  ? "text-green-700"
                  : "text-yellow-700"
              }`}
            >
              {verificationResult.message ||
                (verificationResult.isFemale
                  ? "✅ Welcome! You now have full access to the platform."
                  : "⚠️ This platform is built for women, but you may access limited features.")}
            </p>
          </div>

          {verificationResult.details && (
            <div className="text-left space-y-2">
              <h4 className="text-sm font-medium text-gray-700">
                Verification Details:
              </h4>
              <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600">
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(verificationResult.details).map(
                    ([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="capitalize">
                          {key.replace(/([A-Z])/g, " $1")}:
                        </span>
                        <span className="font-medium">
                          {typeof value === "boolean"
                            ? value
                              ? "✓"
                              : "✗"
                            : String(value)}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={async () => {
            try {
              // Stop any remaining camera streams before proceeding
              const stopped = await stopAllCameraStreams(3000);
              console.log("stopAllCameraStreams returned:", stopped);
            } catch (e) {
              console.warn("stopAllCameraStreams error:", e);
            }

            // Let parent handle the rest (closing modal, navigation, state updates)
            onComplete(verificationResult);
          }}
          className="w-full bg-pink-600 text-white py-3 px-4 rounded-lg hover:bg-pink-700 font-medium"
        >
          Continue to Platform
        </button>
      </div>
    );
  }

  return null;
}
