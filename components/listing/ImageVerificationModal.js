"use client";

import {
  Loader2,
  CheckCircle,
  AlertCircle,
  Upload,
  Shield,
} from "lucide-react";

/**
 * ImageVerificationModal
 *
 * Standalone modal for displaying NSFW image verification progress
 * Shows during image upload and verification process
 *
 * @param {Object} progress - Progress state object
 * @param {string} progress.status - Current status (verifying, uploading, verified, failed, error)
 * @param {string} progress.stage - Current stage (initializing, analyzing, analysis_complete, uploading)
 * @param {string} progress.message - Progress message to display
 * @param {number} progress.total - Total items to process
 * @param {number} progress.current - Current item being processed
 */
const ImageVerificationModal = ({ progress }) => {
  if (!progress) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div
          className={`px-6 py-4 border-b ${
            progress.status === "verifying"
              ? "bg-blue-50 border-blue-200"
              : progress.status === "uploading"
              ? "bg-indigo-50 border-indigo-200"
              : progress.status === "verified"
              ? "bg-green-50 border-green-200"
              : "bg-red-50 border-red-200"
          }`}
        >
          <div className="flex items-center space-x-3">
            {progress.status === "verifying" && (
              <>
                <div className="p-2 bg-blue-100 rounded-full">
                  <Shield className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-blue-900">
                    {progress.stage === "initializing"
                      ? "Initializing Verification"
                      : "Analyzing Images"}
                  </h3>
                  <p className="text-xs text-blue-600">
                    AI content verification in progress
                  </p>
                </div>
              </>
            )}
            {progress.status === "uploading" && (
              <>
                <div className="p-2 bg-indigo-100 rounded-full">
                  <Upload className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-indigo-900">
                    Uploading Images
                  </h3>
                  <p className="text-xs text-indigo-600">
                    Saving verified images to storage
                  </p>
                </div>
              </>
            )}
            {progress.status === "verified" && (
              <>
                <div className="p-2 bg-green-100 rounded-full">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-green-900">
                    Verification Complete
                  </h3>
                  <p className="text-xs text-green-600">
                    All images passed verification
                  </p>
                </div>
              </>
            )}
            {(progress.status === "failed" || progress.status === "error") && (
              <>
                <div className="p-2 bg-red-100 rounded-full">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-red-900">
                    Verification Failed
                  </h3>
                  <p className="text-xs text-red-600">
                    Image verification error
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Status Message */}
          <div className="mb-4">
            <p className="text-sm text-gray-700 leading-relaxed">
              {progress.message}
            </p>
          </div>

          {/* Progress Bar */}
          {progress.current !== undefined && progress.total && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 font-medium">Progress</span>
                <span
                  className={`font-semibold ${
                    progress.status === "verifying"
                      ? "text-blue-600"
                      : progress.status === "uploading"
                      ? "text-indigo-600"
                      : progress.status === "verified"
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ease-out ${
                    progress.status === "verifying"
                      ? "bg-gradient-to-r from-blue-500 to-blue-600"
                      : progress.status === "uploading"
                      ? "bg-gradient-to-r from-indigo-500 to-indigo-600"
                      : progress.status === "verified"
                      ? "bg-gradient-to-r from-green-500 to-green-600"
                      : "bg-gradient-to-r from-red-500 to-red-600"
                  }`}
                  style={{
                    width: `${(progress.current / progress.total) * 100}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>0%</span>
                <span>
                  {Math.round((progress.current / progress.total) * 100)}%
                </span>
                <span>100%</span>
              </div>
            </div>
          )}

          {/* Loading Spinner */}
          {(progress.status === "verifying" ||
            progress.status === "uploading") && (
            <div className="mt-6 flex justify-center">
              <Loader2
                className={`w-8 h-8 animate-spin ${
                  progress.status === "verifying"
                    ? "text-blue-600"
                    : "text-indigo-600"
                }`}
              />
            </div>
          )}

          {/* Success Icon */}
          {progress.status === "verified" && (
            <div className="mt-6 flex justify-center">
              <div className="p-3 bg-green-100 rounded-full animate-pulse">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
            </div>
          )}

          {/* Error Icon */}
          {(progress.status === "failed" || progress.status === "error") && (
            <div className="mt-6 flex justify-center">
              <div className="p-3 bg-red-100 rounded-full">
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
            </div>
          )}

          {/* Additional Info */}
          {progress.status === "verifying" &&
            progress.stage === "analyzing" && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs text-blue-700 leading-relaxed">
                  <Shield className="w-3.5 h-3.5 inline mr-1" />
                  First-time verification may take 10-15 seconds while loading
                  the AI model. Subsequent verifications will be faster.
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ImageVerificationModal;
