"use client";

import {
  useState,
  useRef,
  useEffect,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  Eye,
  EyeOff,
  Camera,
  AlertTriangle,
  Users,
  CheckCircle,
  XCircle,
  User,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMediaPipe } from "@/hooks/useMediaPipe";
import { useLivenessGuide } from "@/hooks/useLivenessGuide";

const LivenessDetection = forwardRef(function LivenessDetection(
  {
    isActive,
    onFaceDetected,
    onChallengeComplete,
    onChallengeFail,
    currentChallenge,
    onProgressUpdate,
    guideType = "basic", // New prop to control guide type
  },
  ref
) {
  const { toast } = useToast();
  const { faceMesh, isLoaded, error: mediaPipeError } = useMediaPipe();
  const { GuideComponent } = useLivenessGuide(guideType);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const cameraRef = useRef(null);
  const currentChallengeRef = useRef(currentChallenge);
  const gestureDataRef = useRef(null);
  const challengeCompletedRef = useRef(false); // Track if challenge is already completed
  const [stream, setStream] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [multipleFacesDetected, setMultipleFacesDetected] = useState(false);
  const [faceCount, setFaceCount] = useState(0);
  const [userGuidanceMessage, setUserGuidanceMessage] = useState("");
  const [showGuidance, setShowGuidance] = useState(false);
  const [currentGestureData, setCurrentGestureData] = useState({
    startTime: Date.now(),
    progress: 0,
    detectionCount: 0,
    requiredDetections: 1,
    gestureStartTime: null,
    isActive: false,
  });
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [detectionActive, setDetectionActive] = useState(false);

  // Add state to track challenge completion for hiding guide
  useEffect(() => {
    setChallengeCompleted(currentGestureData.progress >= 100);
  }, [currentGestureData.progress]);

  // Initialize when active
  useEffect(() => {
    if (isActive && isLoaded) {
      initializeDetection();
    } else if (!isActive) {
      cleanup();
    }
    return cleanup;
  }, [isActive, isLoaded]);

  // Keep gesture data ref updated
  useEffect(() => {
    gestureDataRef.current = currentGestureData;
  }, [currentGestureData]);

  // Reset gesture data when challenge changes
  useEffect(() => {
    // console.log('LivenessDetection: currentChallenge prop changed to:', currentChallenge?.id || 'null', 'at timestamp:', Date.now())
    currentChallengeRef.current = currentChallenge;
    if (currentChallenge) {
      // console.log('Challenge changed, resetting gesture data:', currentChallenge.id)
      challengeCompletedRef.current = false; // Reset completion flag
      resetGestureData();
    }
  }, [currentChallenge]);

  const captureImage = () => {
    try {
      if (!videoRef.current) {
        // console.error('Video ref not available for capture')
        return null;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!canvas) {
        // console.error('Canvas ref not available for capture')
        return null;
      }

      const context = canvas.getContext("2d");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to base64 image data
      const imageData = canvas.toDataURL("image/jpeg", 0.8);
      // console.log('Image captured successfully:', imageData.length)
      return imageData;
    } catch (error) {
      // console.error('Error capturing image:', error)
      return null;
    }
  };

  const cleanup = () => {
    console.log("🧹 LivenessDetection: Cleaning up camera resources...");
    setDetectionActive(false);

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // Stop all media tracks
    if (stream) {
      console.log("🎥 Stopping camera stream...");
      stream.getTracks().forEach((track) => {
        track.stop();
        console.log(`📹 Stopped track: ${track.kind} - ${track.label}`);
      });
      setStream(null);
    }

    // Clear video source
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (cameraRef.current) {
      try {
        cameraRef.current.stop();
      } catch (e) {
        console.warn("Camera stop error:", e);
      }
      cameraRef.current = null;
    }

    // Remove any global references used for external cleanup/debugging
    try {
      if (typeof window !== "undefined") {
        try {
          if (window._genderVerificationStream) {
            window._genderVerificationStream.getTracks()?.forEach((t) => {
              try {
                t.stop();
              } catch (e) {
                // ignore
              }
            });
          }
        } catch (e) {
          // ignore
        }
        try {
          delete window._genderVerificationStream;
        } catch (e) {}
        try {
          delete window._genderVerificationCameraRef;
        } catch (e) {}
        try {
          delete window._genderVerificationCleanup;
        } catch (e) {}
      }
    } catch (e) {
      // ignore
    }

    console.log("✅ Camera cleanup completed");
  };

  const resetGestureData = () => {
    // console.log('Resetting gesture data for challenge:', currentChallenge?.id)
    const newGestureData = {
      startTime: Date.now(),
      progress: 0,
      detectionCount: 0,
      requiredDetections: currentChallenge?.requiredCount || 1,
      gestureStartTime: null,
      isActive: false,
    };
    setCurrentGestureData(newGestureData);
    // console.log('Gesture data reset to:', newGestureData)
    onProgressUpdate?.(0);
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      });

      setStream(mediaStream);

      // expose current stream globally so external callers can stop it if needed
      try {
        if (typeof window !== "undefined") {
          window._genderVerificationStream = mediaStream;
        }
      } catch (e) {
        // ignore
      }

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }

      return true;
    } catch (error) {
      // console.error('Camera error:', error)
      toast({
        title: "Camera Error",
        description: "Please allow camera access",
        variant: "destructive",
      });
      onChallengeFail("Camera access denied");
      return false;
    }
  };

  const initializeDetection = async () => {
    const cameraStarted = await startCamera();
    if (!cameraStarted) return;

    // Wait for video to be ready
    setTimeout(() => {
      if (isActive) {
        startDetectionLoop();
      }
    }, 1000);
  };

  const startDetectionLoop = async () => {
    if (!videoRef.current || !isLoaded) return;

    try {
      // Configure MediaPipe - only face detection for blink detection
      if (faceMesh) {
        faceMesh.onResults(onFaceMeshResults);
      }

      // Try to initialize Camera with different approaches
      let camera = null;

      try {
        // Use global Camera from CDN (most reliable)
        if (window.Camera) {
          camera = new window.Camera(videoRef.current, {
            onFrame: async () => {
              if (videoRef.current?.readyState >= 2) {
                const video = videoRef.current;

                // Process only face detection for blink detection
                if (faceMesh) {
                  await faceMesh.send({ image: video }).catch(console.warn);
                }
              }
            },
            width: 640,
            height: 480,
          });
        } else {
          // If Camera global isn't available, skip advanced detection and use fallback
          throw new Error("Camera constructor not available");
        }
      } catch (cameraError) {
        // console.warn('Camera initialization failed:', cameraError);
        throw cameraError;
      }

      if (camera) {
        cameraRef.current = camera;
        // expose camera ref globally to allow manual stop if necessary
        try {
          if (typeof window !== "undefined") {
            window._genderVerificationCameraRef = cameraRef.current;
          }
        } catch (e) {
          // ignore
        }
        await camera.start();
        setDetectionActive(true);
      } else {
        throw new Error("Failed to initialize Camera");
      }
    } catch (error) {
      // console.error('Detection error:', error)
      // Fallback to basic detection
      startFallbackDetection();
    }
  };

  const startFallbackDetection = () => {
    let frameCount = 0;

    const detectFaces = () => {
      if (!videoRef.current || !isActive) return;

      frameCount++;

      // Basic face detection - assume face present if video is playing
      if (videoRef.current.readyState >= 2 && frameCount > 30) {
        setFaceDetected(true);
        onFaceDetected(true);
      }

      if (isActive) {
        animationFrameRef.current = requestAnimationFrame(detectFaces);
      }
    };
    setDetectionActive(true);
    detectFaces();
  };

  // Helper function to show user guidance messages
  const showUserGuidance = (message, duration = 3000) => {
    setUserGuidanceMessage(message);
    setShowGuidance(true);
    setTimeout(() => {
      setShowGuidance(false);
    }, duration);
  };

  // Natural guidance messages for different scenarios
  const naturalGuidanceMessages = {
    multipleFaces: [
      "Please ensure only one person is visible. Move to a private space if needed.",
      "Multiple faces detected. Please be alone in the camera view.",
      "Make sure you're the only person visible to continue verification.",
    ],
    noFace: [
      "Please position your face clearly in the camera view and stay natural.",
      "Move closer to the camera and keep your face centered naturally.",
      "Position yourself so your face is clearly visible and relaxed.",
    ],
    preparing: [
      "Relax and look at the camera naturally. We'll guide you through the process.",
      "Stay calm and natural. The verification will start shortly.",
      "Keep your face in view and maintain a natural expression.",
    ],
    blinkDetected: [
      "Great! Blink detected. Continue to act naturally.",
      "Perfect blink! Stay relaxed and natural.",
      "Well done! Keep your natural expression.",
    ],
  };

  // Function to get a random natural guidance message
  const getRandomGuidance = (category) => {
    const messages = naturalGuidanceMessages[category] || [];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  const onFaceMeshResults = (results) => {
    const faceCount = results.multiFaceLandmarks
      ? results.multiFaceLandmarks.length
      : 0;
    const hasFace = faceCount > 0;
    const hasMultipleFaces = faceCount > 1;
    const challenge = currentChallengeRef.current;

    setFaceCount(faceCount);
    setFaceDetected(hasFace);
    setMultipleFacesDetected(hasMultipleFaces);
    onFaceDetected(hasFace);

    // Handle multiple faces detection
    if (hasMultipleFaces) {
      const message = getRandomGuidance("multipleFaces");
      showUserGuidance(message);
      return; // Don't proceed with challenge if multiple faces detected
    }

    // Handle single face detection and challenges
    if (hasFace && challenge && challenge.id === "blink") {
      const landmarks = results.multiFaceLandmarks[0];
      checkFaceChallenge(landmarks);
    } else {
      if (!hasFace) {
        const message = getRandomGuidance("noFace");
        showUserGuidance(message);
      }
      if (!challenge) {
        // console.log('No challenge set for FaceMesh processing')
      }
      if (challenge && challenge.id !== "blink") {
        // console.log('Unsupported challenge type:', challenge.id, '- only blink detection is supported')
      }
    }
  };

  const checkFaceChallenge = (landmarks) => {
    const challenge = currentChallengeRef.current;
    if (!challenge || !currentGestureData) return;

    // Only support blink detection
    if (challenge.id === "blink") {
      checkBlinkChallenge(landmarks, challenge);
    }
  };

  const checkBlinkChallenge = (landmarks, challenge) => {
    const leftEye = calculateEyeAspectRatio(landmarks, "left");
    const rightEye = calculateEyeAspectRatio(landmarks, "right");
    const avgEyeRatio = (leftEye + rightEye) / 2;

    // Use ref to get the most current gesture data (avoiding stale closure)
    const currentData = gestureDataRef.current;

    // Debug logging with current state
    // console.log('Blink detection:', {
    //   leftEye: leftEye.toFixed(3),
    //   rightEye: rightEye.toFixed(3),
    //   avgEyeRatio: avgEyeRatio.toFixed(3),
    //   isActive: currentData.isActive,
    //   detectionCount: currentData.detectionCount,
    //   requiredCount: challenge.requiredCount
    // })

    // Adjusted thresholds based on your eye ratios
    // Close threshold: < 0.18 (more restrictive)
    // Open threshold: > 0.23 (less restrictive)
    if (avgEyeRatio < 0.18) {
      if (!currentData.isActive) {
        // console.log('🟢 Blink started - eyes closing, ratio:', avgEyeRatio.toFixed(3))
        setCurrentGestureData((prev) => ({
          ...prev,
          isActive: true,
          gestureStartTime: Date.now(),
        }));
      }
    }
    // Detect blink end (eyes opening) - adjusted threshold
    else if (avgEyeRatio > 0.23 && currentData.isActive) {
      const blinkDuration = Date.now() - currentData.gestureStartTime;

      // console.log('👁️ Blink ended - eyes opening, ratio:', avgEyeRatio.toFixed(3), 'duration:', blinkDuration + 'ms')

      // Accept blinks between 100ms and 1000ms (more lenient duration)
      if (blinkDuration > 100 && blinkDuration < 1000) {
        const newCount = currentData.detectionCount + 1;
        const progress = (newCount / challenge.requiredCount) * 100;

        // console.log('✅ Valid blink detected!', {
        //   newCount,
        //   requiredCount: challenge.requiredCount,
        //   progress: progress.toFixed(1) + '%',
        //   duration: blinkDuration + 'ms'
        // })

        setCurrentGestureData((prev) => ({
          ...prev,
          isActive: false,
          detectionCount: newCount,
          progress,
        }));
        onProgressUpdate?.(progress);

        // Show natural success guidance
        if (newCount < challenge.requiredCount) {
          const message = getRandomGuidance("blinkDetected");
          showUserGuidance(message, 1500);
        }

        // Check if challenge is completed and hasn't been processed yet
        if (
          newCount >= challenge.requiredCount &&
          !challengeCompletedRef.current
        ) {
          // Mark challenge as completed to prevent multiple triggers
          challengeCompletedRef.current = true;

          console.log("🎉 All blinks completed! Challenge success!");
          onProgressUpdate?.(100);
          setCurrentGestureData((prev) => ({ ...prev, progress: 100 }));
          // Capture frame immediately after challenge completion and pass to verification
          setTimeout(() => {
            const capturedFrame = captureImage();
            if (capturedFrame) {
              console.log("🖼️ LIVENESS FRAME CAPTURED:", {
                frameSize: capturedFrame.length,
                timestamp: new Date().toISOString(),
                challengeId: challenge.id,
                detectionCount: newCount,
                requiredCount: challenge.requiredCount,
                framePreview: capturedFrame.substring(0, 100) + "...",
                completionNumber: 1, // This should only happen once
              });
              console.log("📞 CALLING onChallengeComplete WITH FRAME:", {
                hasOnChallengeComplete: !!onChallengeComplete,
                frameSize: capturedFrame.length,
                timestamp: new Date().toISOString(),
              });
              onChallengeComplete(capturedFrame); // Pass captured frame to parent
            } else {
              console.error("❌ LIVENESS FRAME CAPTURE FAILED:", {
                timestamp: new Date().toISOString(),
                challengeId: challenge.id,
                error: "captureImage() returned null or undefined",
              });
              console.log("📞 CALLING onChallengeComplete WITHOUT FRAME");
              onChallengeComplete(); // Fallback without frame
            }
          }, 500); // Small delay to ensure final blink is completed
        } else if (
          newCount >= challenge.requiredCount &&
          challengeCompletedRef.current
        ) {
          console.log(
            "⚠️ Challenge already completed, ignoring additional blink:",
            {
              newCount,
              requiredCount: challenge.requiredCount,
              alreadyCompleted: challengeCompletedRef.current,
              timestamp: new Date().toISOString(),
            }
          );
        }
      } else {
        // console.log('❌ Blink duration invalid:', blinkDuration + 'ms (should be 100-1000ms)')
        setCurrentGestureData((prev) => ({ ...prev, isActive: false }));
      }
    }
  };

  const calculateEyeAspectRatio = (landmarks, eye) => {
    let eyePoints;
    if (eye === "left") {
      eyePoints = [33, 7, 163, 144, 145, 153];
    } else {
      eyePoints = [362, 382, 381, 380, 374, 373];
    }

    const eyeLandmarks = eyePoints.map((index) => landmarks[index]);
    const vertical1 = Math.abs(eyeLandmarks[1].y - eyeLandmarks[5].y);
    const vertical2 = Math.abs(eyeLandmarks[2].y - eyeLandmarks[4].y);
    const horizontal = Math.abs(eyeLandmarks[0].x - eyeLandmarks[3].x);
    return (vertical1 + vertical2) / (2.0 * horizontal);
  };

  // Expose methods to parent component via ref
  useImperativeHandle(
    ref,
    () => ({
      captureImage,
      cleanup,
      // Start camera immediately (useful to call from a user gesture to trigger permission prompt)
      start: async () => {
        try {
          const started = await startCamera();
          // If camera successfully started, kick off detection loop if active
          if (started && isActive && isLoaded) {
            startDetectionLoop();
          }
          return started;
        } catch (e) {
          return false;
        }
      },
    }),
    [captureImage, cleanup, isActive, isLoaded, startCamera, startDetectionLoop]
  );
  // expose cleanup function globally for manual invocation/debugging
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        window._genderVerificationCleanup = cleanup;
      }
    } catch (e) {
      // ignore
    }
    return () => {
      try {
        if (typeof window !== "undefined") {
          delete window._genderVerificationCleanup;
        }
      } catch (e) {
        // ignore
      }
    };
  }, [cleanup]);
  // Listen for global stop-camera event so external handlers can force cleanup
  useEffect(() => {
    const handler = (e) => {
      try {
        console.log(
          "🛑 Received sheconomy:stop-camera event, performing cleanup",
          e?.detail
        );
      } catch (err) {
        // ignore
      }
      cleanup();
    };

    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("sheconomy:stop-camera", handler);
    }

    return () => {
      try {
        if (typeof window !== "undefined" && window.removeEventListener) {
          window.removeEventListener("sheconomy:stop-camera", handler);
        }
      } catch (e) {
        // ignore
      }
    };
  }, []);

  return (
    <div className="relative">
      <video
        ref={videoRef}
        className="w-full h-64 bg-black rounded-lg"
        autoPlay
        muted
        playsInline
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Multiple Faces Warning */}
      {multipleFacesDetected && (
        <div className="absolute top-2 left-2 right-2 bg-red-500 text-white p-3 rounded-lg border-2 border-red-400 shadow-lg z-20">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5" />
            <div>
              <div className="font-semibold">Multiple Faces Detected!</div>
              <div className="text-sm">
                Please ensure only you are visible in the camera
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Guidance Messages */}
      {showGuidance && userGuidanceMessage && !multipleFacesDetected && (
        <div className="absolute top-2 left-2 right-2 bg-blue-500 text-white p-3 rounded-lg border-2 border-blue-400 shadow-lg animate-pulse z-20">
          <div className="flex items-center space-x-2">
            <User className="w-5 h-5" />
            <div className="text-sm">{userGuidanceMessage}</div>
          </div>
        </div>
      )}

      {/* Blink Challenge Guide - Hide after challenge completion */}
      {!challengeCompleted && (
        <GuideComponent
          isActive={isActive}
          faceDetected={faceDetected}
          detectionActive={detectionActive}
          currentChallenge={currentChallenge}
          gestureData={currentGestureData}
          position="bottom"
        />
      )}

      {/* Debug info with icons */}
      <div className="absolute bottom-2 left-2 bg-black bg-opacity-75 text-white text-xs p-2 rounded z-10">
        <div className="flex items-center space-x-1">
          {faceDetected ? (
            <CheckCircle className="w-3 h-3 text-green-400" />
          ) : (
            <XCircle className="w-3 h-3 text-red-400" />
          )}
          <span>Face: {faceDetected ? "Detected" : "Not Found"}</span>
        </div>
        <div className="flex items-center space-x-1">
          {detectionActive ? (
            <Eye className="w-3 h-3 text-green-400" />
          ) : (
            <EyeOff className="w-3 h-3 text-red-400" />
          )}
          <span>Detection: {detectionActive ? "Active" : "Inactive"}</span>
        </div>
        {faceCount > 0 && (
          <div className="flex items-center space-x-1">
            <Users className="w-3 h-3 text-blue-400" />
            <span>Faces: {faceCount}</span>
          </div>
        )}
        {mediaPipeError && (
          <div className="flex items-center space-x-1 text-red-400">
            <AlertTriangle className="w-3 h-3" />
            <span>Error: {mediaPipeError}</span>
          </div>
        )}
      </div>
    </div>
  );
});

export default LivenessDetection;
