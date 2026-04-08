/**
 * Payment Provider Card Component - Enhanced Redesign
 * Individual card showing payment provider connection status
 * Default provider features prominent gradient styling
 */

"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Settings,
  Loader2,
  Info,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  Key,
  Shield,
} from "lucide-react";
import {
  PAYMENT_PROVIDERS,
  PAYMENT_ACCOUNT_STATUS,
  CONNECTION_TYPES,
  getProviderDisplayInfo,
  isCredentialProvider,
  getRegionDisplayName,
} from "@/lib/utils/payment-utils";

export default function PaymentProviderCard({
  provider,
  account = null,
  onConnect,
  onDisconnect,
  onConfigure,
  isLoading = false,
  showRegion = true,
}) {
  const [expanded, setExpanded] = useState(false);
  const isConnected =
    account &&
    (account.is_active || account.status === PAYMENT_ACCOUNT_STATUS.CONNECTED);
  const hasError =
    account &&
    !account.is_active &&
    account.status !== PAYMENT_ACCOUNT_STATUS.CONNECTED;

  // Check connection type properly
  const providerConnectionType =
    provider.connectionType || CONNECTION_TYPES.OAUTH;
  const isOAuthProvider = providerConnectionType === CONNECTION_TYPES.OAUTH;
  const isCredentialBasedProvider =
    providerConnectionType === CONNECTION_TYPES.CREDENTIAL;
  const isManualProvider = providerConnectionType === CONNECTION_TYPES.MANUAL;
  const isConnectable =
    provider.isActive !== false &&
    (isOAuthProvider || isCredentialBasedProvider);

  // OAuth integrations are intentionally hidden in vendor UI.
  if (isOAuthProvider) {
    return null;
  }

  const getStatusBadge = () => {
    if (isConnected) {
      return (
        <Badge className="bg-green-100 text-green-800 border-green-300 flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          Connected
        </Badge>
      );
    }
    if (hasError) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Error
        </Badge>
      );
    }
    if (!isConnectable) {
      return (
        <Badge variant="secondary" className="bg-gray-100 text-gray-600">
          Coming Soon
        </Badge>
      );
    }
    // Show connection type badge
    if (isCredentialBasedProvider) {
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <Key className="w-3 h-3" />
          API Key
        </Badge>
      );
    }
    return <Badge variant="outline">Not Connected</Badge>;
  };

  const handleAction = () => {
    if (isConnected) {
      onDisconnect?.(provider.id);
    } else {
      onConnect?.(provider.id);
    }
  };

  const toggleExpand = () => {
    setExpanded(!expanded);
  };

  // Default provider gets special styling
  if (provider.isDefault) {
    return (
      <Card className="relative overflow-hidden w-full max-w-md mx-auto sm:max-w-full group">
        {/* Animated gradient border effect */}
        <div className="absolute -inset-[2px] bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 rounded-lg opacity-75 group-hover:opacity-100 transition duration-300 animate-pulse" />

        {/* Inner card content */}
        <div className="relative bg-white dark:bg-gray-950 rounded-lg">
          {/* Gradient background overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-pink-50 to-purple-50 dark:from-purple-950/20 dark:via-pink-950/20 dark:to-purple-950/20 rounded-lg opacity-50" />

          <CardHeader className="relative pb-3 pt-4">
            <div className="flex flex-col space-y-3">
              <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${provider.bgColor} ring-2 ring-purple-200 dark:ring-purple-800`}
                  >
                    <CreditCard className={`w-6 h-6 ${provider.textColor}`} />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      {provider.name}
                    </CardTitle>
                    <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                      <Zap className="w-3 h-3 text-purple-600" />
                      Fastest & Most Reliable
                    </p>
                  </div>
                </div>
                <div className="sm:self-start">{getStatusBadge()}</div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="relative space-y-4 pb-5">
            {/* Connection Info */}
            {isConnected && account && (
              <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg border-2 border-green-300 dark:border-green-700 shadow-sm">
                <div className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                  <div className="text-sm space-y-1.5">
                    <p className="font-semibold text-green-800 dark:text-green-300">
                      Connected Successfully
                    </p>
                    {account.account_info?.account_name && (
                      <p className="text-green-700 dark:text-green-400">
                        <span className="font-medium">Account:</span>{" "}
                        {account.account_info.account_name}
                      </p>
                    )}
                    {account.account_info?.email && (
                      <p className="text-green-700 dark:text-green-400">
                        <span className="font-medium">Email:</span>{" "}
                        {account.account_info.email}
                      </p>
                    )}
                    <p className="text-green-700 dark:text-green-400">
                      <span className="font-medium">Connected:</span>{" "}
                      {new Date(account.connected_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Error Info */}
            {hasError && account && (
              <div className="p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950/30 dark:to-orange-950/30 rounded-lg border-2 border-red-300 dark:border-red-700 shadow-sm">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-semibold text-red-800 dark:text-red-300">
                      Connection Error
                    </p>
                    <p className="text-red-700 dark:text-red-400">
                      {account.error_message || "Please reconnect your account"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Connection Info */}
            {!isConnected && (
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-lg border-2 border-blue-300 dark:border-blue-700 shadow-sm">
                <div className="flex items-start space-x-2">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-semibold text-blue-800 dark:text-blue-300">
                      Secure Credential Connection
                    </p>
                    <p className="text-blue-700 dark:text-blue-400">
                      Connect {provider.name} using your API credentials. Your
                      credentials are handled securely.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Features List with Expandable Section */}
            <div className="space-y-2">
              <button
                className="flex items-center justify-between w-full cursor-pointer p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/20 transition-colors"
                onClick={toggleExpand}
                aria-expanded={expanded}
                aria-label="Toggle features list"
              >
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Premium Features:
                </p>
                {expanded ? (
                  <ChevronUp className="w-4 h-4 text-purple-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-purple-600" />
                )}
              </button>

              {expanded && (
                <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2 pl-2">
                  {provider.features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <CheckCircle className="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 pt-2">
              {isConnected ? (
                <>
                  <Button
                    variant="outline"
                    onClick={handleAction}
                    disabled={isLoading}
                    className="flex-1 border-purple-300 hover:bg-purple-50 dark:border-purple-700 dark:hover:bg-purple-950/20"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Disconnect
                  </Button>

                  <div className="flex space-x-2 sm:flex-none">
                    {onConfigure && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onConfigure(provider.id)}
                        disabled={isLoading}
                        className="flex-1 sm:flex-none hover:bg-purple-100 dark:hover:bg-purple-950/30"
                      >
                        <Settings className="w-4 h-4 mr-1" />
                        <span className="sm:inline">Configure</span>
                      </Button>
                    )}

                    {provider.dashboardUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          window.open(provider.dashboardUrl, "_blank")
                        }
                        className="flex-1 sm:flex-none hover:bg-purple-100 dark:hover:bg-purple-950/30"
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        <span className="sm:inline">Dashboard</span>
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <Button
                  onClick={handleAction}
                  disabled={isLoading || !isOAuthProvider}
                  className="flex-1 bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 hover:from-purple-700 hover:via-pink-700 hover:to-purple-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CreditCard className="w-4 h-4 mr-2" />
                  )}
                  {isOAuthProvider ? "Connect Now" : "Coming Soon"}
                </Button>
              )}
            </div>

            {/* Additional Info */}
            {provider.processingTime && (
              <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1 pt-2 border-t border-purple-200 dark:border-purple-800">
                <p className="flex items-center justify-between">
                  <span className="font-medium">Processing Time:</span>
                  <span className="text-purple-700 dark:text-purple-400 font-semibold">
                    {provider.processingTime}
                  </span>
                </p>
                {provider.fees && (
                  <p className="flex items-center justify-between">
                    <span className="font-medium">Fees:</span>
                    <span className="text-purple-700 dark:text-purple-400 font-semibold">
                      {provider.fees}
                    </span>
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </div>
      </Card>
    );
  }

  // Standard provider styling (non-default)
  return (
    <Card className="w-full max-w-md mx-auto sm:max-w-full hover:shadow-md transition-shadow duration-200 border border-gray-200 dark:border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center ${provider.bgColor}`}
            >
              <CreditCard className={`w-5 h-5 ${provider.textColor}`} />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold">
                {provider.name}
              </CardTitle>
            </div>
          </div>
          <div className="sm:self-start">{getStatusBadge()}</div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Connection Info */}
        {isConnected && account && (
          <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-start space-x-2">
              <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm space-y-1">
                <p className="font-medium text-green-800 dark:text-green-300">
                  Connected Successfully
                </p>
                {account.account_info?.account_name && (
                  <p className="text-green-700 dark:text-green-400">
                    Account: {account.account_info.account_name}
                  </p>
                )}
                {account.account_info?.email && (
                  <p className="text-green-700 dark:text-green-400">
                    Email: {account.account_info.email}
                  </p>
                )}
                <p className="text-green-700 dark:text-green-400">
                  Connected:{" "}
                  {new Date(account.connected_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Info */}
        {hasError && account && (
          <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-red-800 dark:text-red-300">
                  Connection Error
                </p>
                <p className="text-red-700 dark:text-red-400">
                  {account.error_message || "Please reconnect your account"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* OAuth/Credential Info */}
        {!isConnected && (
          <div
            className={`p-3 rounded-lg border ${
              isCredentialBasedProvider
                ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800"
                : "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
            }`}
          >
            <div className="flex items-start space-x-2">
              {isCredentialBasedProvider ? (
                <Key className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              ) : (
                <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              )}
              <div className="text-sm">
                <p
                  className={`font-medium ${
                    isCredentialBasedProvider
                      ? "text-amber-800 dark:text-amber-300"
                      : "text-blue-800 dark:text-blue-300"
                  }`}
                >
                  {isOAuthProvider
                    ? "Secure OAuth Connection"
                    : "API Key Connection"}
                </p>
                <p
                  className={
                    isCredentialBasedProvider
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-blue-700 dark:text-blue-400"
                  }
                >
                  {isOAuthProvider
                    ? `Connect securely through ${provider.name}'s official OAuth system. Your credentials are never stored.`
                    : `Enter your ${provider.name} API credentials. Your keys are encrypted and stored securely.`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Region badge */}
        {showRegion && provider.region && (
          <Badge variant="outline" className="text-xs">
            {getRegionDisplayName(provider.region)}
          </Badge>
        )}

        {/* Features List with Expandable Section */}
        <div className="space-y-2">
          <button
            className="flex items-center justify-between w-full cursor-pointer p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
            onClick={toggleExpand}
            aria-expanded={expanded}
            aria-label="Toggle features list"
          >
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Features:
            </p>
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>

          {expanded && (
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1.5 pl-2">
              {provider.features.map((feature, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
          {isConnected ? (
            <>
              <Button
                variant="outline"
                onClick={handleAction}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Disconnect
              </Button>

              <div className="flex space-x-2 sm:flex-none">
                {onConfigure && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onConfigure(provider.id)}
                    disabled={isLoading}
                    className="flex-1 sm:flex-none"
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    <span className="sm:inline">Settings</span>
                  </Button>
                )}

                {provider.dashboardUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(provider.dashboardUrl, "_blank")}
                    className="flex-1 sm:flex-none"
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    <span className="sm:inline">View</span>
                  </Button>
                )}
              </div>
            </>
          ) : (
            <Button
              onClick={handleAction}
              disabled={isLoading || !isConnectable}
              className="flex-1"
              style={{
                backgroundColor: isConnectable ? provider.color : undefined,
                color: isConnectable ? "white" : undefined,
              }}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : isOAuthProvider ? (
                <Shield className="w-4 h-4 mr-2" />
              ) : (
                <Key className="w-4 h-4 mr-2" />
              )}
              {isConnectable
                ? isOAuthProvider
                  ? "Connect with OAuth"
                  : "Enter Credentials"
                : "Coming Soon"}
            </Button>
          )}
        </div>

        {/* Coming Soon Notice */}
        {!isConnectable && (
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Integration coming in future updates
          </p>
        )}

        {/* Additional Info */}
        {provider.processingTime && (
          <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
            <p className="flex items-center justify-between">
              <span className="font-medium">Processing Time:</span>
              <span>{provider.processingTime}</span>
            </p>
            {provider.fees && (
              <p className="flex items-center justify-between">
                <span className="font-medium">Fees:</span>
                <span>{provider.fees}</span>
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
