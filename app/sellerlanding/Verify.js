import { useState, useRef, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Camera, CheckCircle2, Loader2, XCircle, Shield, ArrowLeft, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase"

const Verify = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session");

  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [failureMessage, setFailureMessage] = useState("");
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
console.log(isVerifying,"isVerifying")
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setIsCameraReady(false);

    try {
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // Request front camera with explicit constraints for mobile
      const constraints = {
        video: {
          facingMode: "user",
          width: { ideal: 720, max: 1280 },
          height: { ideal: 960, max: 1280 },
        },
        audio: false,
      };

      // Requesting camera access
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Camera stream obtained
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        videoRef.current.onloadedmetadata = () => {
          // Video metadata loaded successfully
          videoRef.current?.play().then(() => {
            setIsCameraReady(true);
          }).catch(() => {
            // Video playback error
            setCameraError("Could not start video playback");
          });
        };
      }
    } catch (error) {
      // Camera access error
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setCameraError(`Camera access denied: ${errorMessage}`);
      toast({
        title: "Camera Access Required",
        description: "Please allow camera access to verify your identity.",
        variant: "destructive",
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraReady(false);
  }, []);

  // Start camera on mount
  useEffect(() => {
    if (sessionId) {
      startCamera();
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [sessionId, startCamera]);

  const captureAndVerify = async () => {
    if (!videoRef.current || !canvasRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    const width = video.videoWidth;
    const height = video.videoHeight;
    
    if (!width || !height || width === 0 || height === 0) {
      toast({
        title: "Camera not ready",
        description: "Please wait for the camera to fully load.",
        variant: "destructive",
      });
      return;
    }

    canvas.width = width;
    canvas.height = height;
    
    // Mirror the image horizontally for selfie view
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    context.setTransform(1, 0, 0, 1, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const imageBase64 = dataUrl.split(',')[1];

    if (!imageBase64 || imageBase64.length < 1000) {
      // Invalid image capture
      toast({
        title: "Capture failed",
        description: "Could not capture image. Please try again.",
        variant: "destructive",
      });
      return;
    }
    // Image captured successfully
    setIsVerifying(true);
    setVerificationFailed(false);

    try {
      const { data, error } = await supabase.functions.invoke('verify-gender', {
        body: { image_base64: imageBase64, session_id: sessionId }
      });

      if (error) {
        setVerificationFailed(true);
        setFailureMessage("Unable to verify. Please try again with better lighting.");
        return;
      }

      if (data.verified) {
        // Broadcast verification success to the main form
        const channel = supabase.channel(`verification:${sessionId}`);
        await channel.subscribe();
        await channel.send({
          type: 'broadcast',
          event: 'verified',
          payload: { verified: true, timestamp: Date.now() }
        });
        // Verification success broadcasted
        
        // Clean up channel after broadcast
        setTimeout(() => {
          supabase.removeChannel(channel);
        }, 1000);

        setIsVerified(true);
        stopCamera();
        toast({
          title: "Verification Successful! 🎉",
          description: data.message,
        });
      } else {
        setVerificationFailed(true);
        setFailureMessage(data.message || "Gender verification was not successful.");
      }
    } catch (error) {
      // Verification error occurred
      setVerificationFailed(true);
      setFailureMessage("Something went wrong. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const retryVerification = () => {
    setVerificationFailed(false);
    setFailureMessage("");
  };

  // Invalid session
  if (!sessionId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Invalid Verification Link</h1>
          <p className="text-muted-foreground mb-6">
            This verification link is invalid or has expired. Please scan a new QR code from the application form.
          </p>
          <Button
            variant="outline"
            onClick={() => window.location.href = "/"}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to Homepage
          </Button>
        </div>
      </div>
    );
  }

  // Verification successful
  if (isVerified) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-scale-in">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2 text-green-600">Verified! 🎉</h1>
          <p className="text-muted-foreground mb-6">
            Your identity has been verified successfully. You can now close this page and continue with your application on the original device.
          </p>
          <div className="bg-muted/50 rounded-xl p-4 text-sm text-muted-foreground">
            <p className="font-medium mb-1">Session ID</p>
            <code className="text-xs">{sessionId.slice(-12)}</code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold">Sheconomy</h1>
            <p className="text-xs text-muted-foreground">Identity Verification</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4">
        <div className="text-center mb-4">
          <h2 className="text-xl font-bold mb-1">Verify Your Identity</h2>
          <p className="text-sm text-muted-foreground">
            Position your face in the frame and tap capture
          </p>
        </div>

        {/* Camera View */}
        <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
          {cameraError ? (
            <div className="flex-1 flex items-center justify-center bg-muted rounded-2xl">
              <div className="text-center p-6">
                <XCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-4">{cameraError}</p>
                <Button onClick={startCamera} variant="outline" className="gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Retry Camera
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative flex-1 rounded-2xl overflow-hidden bg-black min-h-[400px]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ transform: 'scaleX(-1)' }}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
              
              {/* Face guide overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-56 h-72 border-[3px] border-white/60 rounded-full shadow-lg" />
              </div>
              
              {/* Loading indicator */}
              {!isCameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                  <div className="text-center text-white">
                    <Loader2 className="w-10 h-10 animate-spin mx-auto mb-3" />
                    <p className="text-sm">Starting camera...</p>
                  </div>
                </div>
              )}

              {/* Verification failed overlay */}
              {verificationFailed && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                  <div className="text-center text-white p-6">
                    <XCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
                    <p className="text-lg font-semibold mb-2">Verification Failed</p>
                    <p className="text-sm text-white/70 mb-4">{failureMessage}</p>
                    <Button onClick={retryVerification} variant="secondary" className="gap-2">
                      <RefreshCw className="w-4 h-4" />
                      Try Again
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Capture Button */}
          <div className="py-6">
            <Button
              onClick={captureAndVerify}
              disabled={isVerifying || !isCameraReady || verificationFailed}
              size="lg"
              className="w-full h-14 text-lg gap-2 rounded-xl"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Camera className="w-5 h-5" />
                  Capture & Verify
                </>
              )}
            </Button>
          </div>

          {/* Tips */}
          <div className="bg-muted/50 rounded-xl p-4 text-sm text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">Tips for best results:</p>
            <ul className="space-y-1 text-xs">
              <li>• Ensure good lighting on your face</li>
              <li>• Remove sunglasses or face coverings</li>
              <li>• Look directly at the camera</li>
              <li>• Keep your face centered in the oval</li>
            </ul>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-muted-foreground border-t border-border">
        <p>Your data is encrypted and secure</p>
        <p className="mt-1">Session: {sessionId.slice(-8)}</p>
      </footer>
    </div>
  );
};

export default Verify;
