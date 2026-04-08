/**
 * 🎯 OAuth Connection Component
 *
 * Example component showing how to use the OAuth store
 * for connecting vendor accounts to Zoom/Google
 */

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle, RefreshCw, X } from "lucide-react";
import useOAuthStore from "@/stores/oauthStore";
import { OAUTH_PLATFORMS } from "@/lib/services/client/vendor-oauth-service";

function OAuthConnectionComponentContent() {
  const {
    isLoading,
    isDeletingToken,
    error,
    loadAllTokens,
    deleteToken,
    checkValidToken,
    getTokenStatus,
    generateAuthUrl,
    clearError,
    getUserTokens,
    refreshToken,
  } = useOAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Get origin safely for OAuth redirects
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location) {
      setOrigin(window.location.origin);
    }
  }, []);

  const [oauthConfig] = useState({
    zoom: {
      clientId: process.env.NEXT_PUBLIC_ZOOM_CLIENT_ID,
      redirectUri:
        process.env.NEXT_PUBLIC_ZOOM_OAUTH_REDIRECT_URI ||
        `${origin}/oauth/callback/zoom`,
      scope: "meeting:write meeting:read user:read",
    },
    google: {
      clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      redirectUri:
        process.env.NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI ||
        `${origin}/oauth/callback/google`,
      scope: "https://www.googleapis.com/auth/calendar",
    },
  });

  // Load tokens on component mount
  useEffect(() => {
    loadAllTokens();
  }, [loadAllTokens]);
  const handleConnectPlatform = (platform) => {
    const config = oauthConfig[platform];
    if (!config?.clientId) {
      alert(`${platform} OAuth not configured`);
      return;
    }

    // Store current URL to return to after OAuth completion
    const returnUrl = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ''}`;
    const result = generateAuthUrl(platform, { ...config, returnUrl });
    if (result.success) {
      // Redirect to OAuth provider
      router.push(result.url);
    } else {
      alert(`Failed to generate auth URL: ${result.error}`);
    }
  };

  const handleDisconnectPlatform = async (platform) => {
    if (confirm(`Are you sure you want to disconnect ${platform}?`)) {
      await deleteToken(platform);
    }
  };
  const handleRefreshStatus = async (platform) => {
    const status = getTokenStatus(platform);

    // If token is expired and we have a refresh token, try to refresh it
    if (status.isExpired && status.hasRefreshToken) {
      const refreshResult = await refreshToken(platform);
      if (refreshResult.success) {
        // Token refreshed successfully, show success message
        alert(`${platform} token refreshed successfully!`);
      } else {
        // Refresh failed, fall back to checking status
        alert(`Failed to refresh token: ${refreshResult.error}`);
        await checkValidToken(platform);
      }
    } else {
      // Just check the current status
      await checkValidToken(platform);
    }
  };

  const handleGetAllUserTokens = async () => {
    try {
      const result = await getUserTokens();
      if (result.success) {
        console.log("User OAuth Tokens:", result.data);
        alert(
          `Retrieved tokens for: ${Object.keys(result.data)
            .filter((p) => result.data[p] !== null)
            .join(", ")}`
        );
      } else {
        alert(`Failed to get tokens: ${result.error}`);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };
  const renderPlatformCard = (platform) => {
    const status = getTokenStatus(platform);
    const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);

    // // Debug logging to help troubleshoot
    // console.log(`${platformName} Token Status:`, {
    //   hasToken: status.hasToken,
    //   hasRefreshToken: status.hasRefreshToken,
    //   isExpired: status.isExpired,
    //   expiresAt: status.expiresAt
    // })

    return (
      <div key={platform} className="border rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">{platformName}</h3>
          <div
            className={`px-2 py-1 rounded text-sm ${
              status.hasToken
                ? status.isValid
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {status.hasToken
              ? status.isValid
                ? "Connected"
                : status.isExpired
                ? "Expired"
                : "Invalid"
              : "Not Connected"}
          </div>
        </div>{" "}
        {status.hasToken && (
          <div className="text-sm text-gray-600 space-y-1">
            {status.expiresAt && (
              <div>
                Expires: {new Date(status.expiresAt).toLocaleDateString()}
                {status.willExpireSoon && (
                  <span className="text-yellow-600 ml-2">(Expires Soon)</span>
                )}{" "}
                {status.isExpired && (
                  <div className="text-red-600 text-xs mt-1 bg-red-50 p-2 rounded border border-red-200">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      <span className="font-medium">Token Expired</span>
                    </div>
                    <div className="mt-1">
                      Auto-refresh will be attempted when booking is made
                    </div>
                  </div>
                )}
              </div>
            )}{" "}
            {/* Auto-refresh capability indicator */}
            {status.hasRefreshToken && (
              <div className="text-xs text-blue-600 bg-blue-50 p-1 rounded">
                <span className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  <span>Auto-refresh enabled</span>
                </span>
              </div>
            )}
            {/* {status.scope && (
              // <div>Scope: {status.scope}</div>
            )} */}
          </div>
        )}{" "}
        <div className="flex gap-2">
          {status.hasToken ? (
            <>
              <button
                onClick={() => handleRefreshStatus(platform)}
                disabled={isLoading}
                className={`px-3 py-1 text-white rounded text-sm hover:opacity-90 disabled:opacity-50 ${
                  status.isExpired
                    ? "bg-orange-500 hover:bg-orange-600"
                    : "bg-blue-500 hover:bg-blue-600"
                }`}
              >
                {status.isExpired ? "Try Refresh Now" : "Refresh Status"}
              </button>
              <button
                onClick={() => handleDisconnectPlatform(platform)}
                disabled={isDeletingToken}
                className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 disabled:opacity-50"
              >
                {isDeletingToken ? "Disconnecting..." : "Disconnect"}
              </button>
            </>
          ) : (
            <button
              onClick={() => handleConnectPlatform(platform)}
              disabled={isLoading}
              className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
            >
              Connect {platformName}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-2xl font-bold">OAuth Connections</h2>
          <button
            onClick={handleGetAllUserTokens}
            disabled={isLoading}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
          >
            {isLoading ? "Loading..." : "Get All Tokens"}
          </button>
        </div>
        <p className="text-gray-600">
          Connect your accounts to enable automatic meeting creation for your
          services.
        </p>
      </div>
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          <div className="flex justify-between items-center">
            <span>{error}</span>{" "}
            <button
              onClick={clearError}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {isLoading && (
        <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded">
          Loading OAuth tokens...
        </div>
      )}{" "}
      <div className="space-y-4">
        {Object.values(OAUTH_PLATFORMS).map(renderPlatformCard)}
      </div>
      {/* Token Details Section */}
      {/* {Object.keys(tokens).length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold mb-3">Current Token Details:</h3>
          <div className="space-y-3">
            {Object.entries(tokens).map(([platform, token]) => (
              <div key={platform} className="bg-white p-3 rounded border">
                <div className="font-medium text-sm text-gray-700 mb-2">
                  {platform.charAt(0).toUpperCase() + platform.slice(1)}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                  <div>ID: {token?.id || 'N/A'}</div>
                  <div>Type: {token?.token_type || 'N/A'}</div>
                  <div>Expires: {token?.expires_at ? new Date(token.expires_at).toLocaleString() : 'Never'}</div>
                  <div>Status: {token?.is_expired ? 'Expired' : 'Valid'}</div>
                  <div className="col-span-2">Scope: {token?.scope || 'N/A'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )} */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        {" "}
        <h3 className="font-semibold mb-2">How it works:</h3>
        <ul className="text-sm text-gray-600 space-y-1">
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
            <span>
              Connect your Zoom or Google account to enable automatic meeting
              creation
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
            <span>
              These tokens are used only for creating meetings on your behalf
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
            <span>You can disconnect at any time</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default function OAuthConnectionComponent() {
  return (
    <Suspense fallback={<div className="animate-pulse bg-gray-200 rounded-lg h-64"></div>}>
      <OAuthConnectionComponentContent />
    </Suspense>
  );
}
