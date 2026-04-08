/**
 * Payment Connection Modal Component
 * Modal for vendors to connect their payment provider accounts
 * Supports both OAuth and credential-based connections
 * Enhanced with 40+ payment gateways
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CreditCard,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
  Info,
  Key,
  Eye,
  EyeOff,
  HelpCircle,
  ArrowLeft,
  Shield,
} from "lucide-react";
import usePaymentStore from "@/stores/paymentStore";
import {
  PAYMENT_PROVIDERS_CONFIG,
  PAYMENT_PROVIDERS,
  PAYMENT_ACCOUNT_STATUS,
  CONNECTION_TYPES,
  PROVIDER_CREDENTIAL_FIELDS,
  getProviderCredentialFields,
  isCredentialProvider,
  isManualProvider,
  validateProviderCredentials,
  getFrontendVisibleProviders,
  isFrontendVisibleProvider,
} from "@/lib/utils/payment-utils";

export default function PaymentConnectionModal({
  isOpen,
  onClose,
  shopId,
  selectedProvider = null,
}) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState("");
  const [showCredentialForm, setShowCredentialForm] = useState(false);
  const [currentProvider, setCurrentProvider] = useState(null);
  const [credentials, setCredentials] = useState({});
  const [credentialErrors, setCredentialErrors] = useState([]);
  const [showPasswords, setShowPasswords] = useState({});
  const [selectedMode, setSelectedMode] = useState("sandbox");

  const {
    paymentAccounts,
    loadPaymentAccounts,
    connectPaymentAccount,
    savePaymentCredentials,
    isLoading,
  } = usePaymentStore();

  // Load payment accounts when modal opens
  useEffect(() => {
    if (isOpen && shopId) {
      loadPaymentAccounts(shopId);
    }
  }, [isOpen, shopId, loadPaymentAccounts]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setShowCredentialForm(false);
      setCurrentProvider(null);
      setCredentials({});
      setCredentialErrors([]);
      setShowPasswords({});
      setSelectedMode("sandbox");
      setError("");
    }
  }, [isOpen]);

  // Get provider config
  const getProviderConfig = (providerId) => {
    return PAYMENT_PROVIDERS_CONFIG.find((p) => p.id === providerId);
  };

  // Check if provider uses OAuth
  const isOAuthProvider = (providerId) => {
    const provider = getProviderConfig(providerId);
    return (
      provider?.connectionType === CONNECTION_TYPES.OAUTH || provider?.isOAuth
    );
  };

  // Handle credential input change
  const handleCredentialChange = (key, value) => {
    setCredentials((prev) => ({ ...prev, [key]: value }));
    // Clear errors for this field
    setCredentialErrors((prev) => prev.filter((e) => !e.includes(key)));
  };

  // Toggle password visibility
  const togglePasswordVisibility = (key) => {
    setShowPasswords((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Handle connect for OAuth providers
  const handleOAuthConnect = async (providerId) => {
    if (!shopId) {
      setError("Shop ID is required");
      return;
    }

    setIsConnecting(true);
    setError("");

    try {
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "";
      const currentSearch =
        typeof window !== "undefined" ? window.location.search : "";
      const returnUrl = currentSearch
        ? `${currentPath}${currentSearch}&payment_connected=${providerId}`
        : `${currentPath}?payment_connected=${providerId}`;

      // Redirect to OAuth start endpoint
      const oauthUrl = `/api/oauth/${providerId}/start?shop_id=${shopId}&return_url=${encodeURIComponent(
        returnUrl,
      )}`;

      if (typeof window !== "undefined") {
        window.location.href = oauthUrl;
      }
    } catch (err) {
      console.error("OAuth connection error:", err);
      setError("Failed to initiate connection");
      setIsConnecting(false);
    }
  };

  // Handle connect for credential-based providers
  const handleCredentialConnect = async () => {
    if (!shopId || !currentProvider) {
      setError("Shop ID and provider are required");
      return;
    }

    // Validate credentials
    const validation = validateProviderCredentials(
      currentProvider.id,
      credentials,
    );
    if (!validation.valid) {
      setCredentialErrors(validation.errors);
      return;
    }

    setIsConnecting(true);
    setError("");

    try {
      // Save credentials via API
      const result = await savePaymentCredentials(shopId, currentProvider.id, {
        ...credentials,
        mode: selectedMode,
      });

      if (result.success) {
        setShowCredentialForm(false);
        setCurrentProvider(null);
        setCredentials({});
        await loadPaymentAccounts(shopId);
        onClose();
      } else {
        setError(result.error || "Failed to save credentials");
      }
    } catch (err) {
      console.error("Credential save error:", err);
      setError("An unexpected error occurred");
    } finally {
      setIsConnecting(false);
    }
  };

  // Start credential-based connection
  const handleStartCredentialConnection = (providerId) => {
    const provider = getProviderConfig(providerId);
    setCurrentProvider(provider);
    setShowCredentialForm(true);

    // Initialize credentials with default values
    const credConfig = getProviderCredentialFields(providerId);
    if (credConfig?.fields) {
      const defaults = {};
      credConfig.fields.forEach((field) => {
        if (field.defaultValue) {
          defaults[field.key] = field.defaultValue;
        }
      });
      setCredentials(defaults);

      // Set default mode if available
      if (credConfig.modeOptions) {
        setSelectedMode(Object.keys(credConfig.modeOptions)[0]);
      }
    }
  };

  // Handle main connect button click
  const handleConnect = async (providerId) => {
    const provider = getProviderConfig(providerId);

    if (isOAuthProvider(providerId)) {
      await handleOAuthConnect(providerId);
    } else if (
      isCredentialProvider(providerId) ||
      isManualProvider(providerId)
    ) {
      handleStartCredentialConnection(providerId);
    } else {
      setError("Connection type not supported");
    }
  };

  const handleDisconnect = async (providerId) => {
    if (!shopId) return;

    setIsConnecting(true);
    setError("");

    try {
      const { disconnectPaymentAccount } = usePaymentStore.getState();
      await disconnectPaymentAccount(shopId, providerId);
      await loadPaymentAccounts(shopId);
    } catch (err) {
      console.error("Disconnect error:", err);
      setError("Failed to disconnect payment account");
    } finally {
      setIsConnecting(false);
    }
  };

  const getAccountStatus = (providerId) => {
    const account = paymentAccounts.find((acc) => acc.provider === providerId);
    if (!account) return PAYMENT_ACCOUNT_STATUS.DISCONNECTED;
    if (
      account.is_active ||
      account.status === PAYMENT_ACCOUNT_STATUS.CONNECTED
    )
      return PAYMENT_ACCOUNT_STATUS.CONNECTED;
    return "error";
  };

  // Render credential input form
  const renderCredentialForm = () => {
    if (!currentProvider) return null;

    const credConfig = getProviderCredentialFields(currentProvider.id);
    if (!credConfig) return null;

    return (
      <div className="space-y-4">
        {/* Back button */}
        <div className="flex items-center space-x-2 pb-2 border-b">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowCredentialForm(false);
              setCurrentProvider(null);
              setCredentials({});
              setCredentialErrors([]);
            }}
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center space-x-2">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${currentProvider.bgColor}`}
            >
              <CreditCard className={`w-4 h-4 ${currentProvider.textColor}`} />
            </div>
            <span className="font-medium">{currentProvider.name}</span>
          </div>
        </div>

        {/* Security notice */}
        <div className="p-3 bg-blue-50 rounded-lg flex items-start space-x-2">
          <Shield className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-700">
            <p className="font-medium">Secure Credential Storage</p>
            <p>
              Your credentials are encrypted and stored securely. We never share
              them with third parties.
            </p>
          </div>
        </div>

        {/* Validation errors */}
        {credentialErrors.length > 0 && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <ul className="text-sm text-red-700 space-y-1">
              {credentialErrors.map((err, idx) => (
                <li key={idx} className="flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{err}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Mode selector */}
        {credConfig.modeOptions && !credConfig.noModeSelector && (
          <div className="space-y-2">
            <Label>Environment Mode</Label>
            <Select value={selectedMode} onValueChange={setSelectedMode}>
              <SelectTrigger>
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(credConfig.modeOptions).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Credential fields */}
        {credConfig.fields.map((field) => (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>

            {field.type === "textarea" ? (
              <Textarea
                id={field.key}
                value={credentials[field.key] || ""}
                onChange={(e) =>
                  handleCredentialChange(field.key, e.target.value)
                }
                placeholder={
                  field.placeholder || `Enter ${field.label.toLowerCase()}`
                }
                rows={3}
              />
            ) : field.type === "select" ? (
              <Select
                value={credentials[field.key] || ""}
                onValueChange={(value) =>
                  handleCredentialChange(field.key, value)
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={`Select ${field.label.toLowerCase()}`}
                  />
                </SelectTrigger>
                <SelectContent>
                  {field.options?.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : field.type === "password" ? (
              <div className="relative">
                <Input
                  id={field.key}
                  type={showPasswords[field.key] ? "text" : "password"}
                  value={credentials[field.key] || ""}
                  onChange={(e) =>
                    handleCredentialChange(field.key, e.target.value)
                  }
                  placeholder={
                    field.placeholder || `Enter ${field.label.toLowerCase()}`
                  }
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => togglePasswordVisibility(field.key)}
                >
                  {showPasswords[field.key] ? (
                    <EyeOff className="w-4 h-4 text-gray-400" />
                  ) : (
                    <Eye className="w-4 h-4 text-gray-400" />
                  )}
                </Button>
              </div>
            ) : (
              <Input
                id={field.key}
                type={field.type || "text"}
                value={credentials[field.key] || ""}
                onChange={(e) =>
                  handleCredentialChange(field.key, e.target.value)
                }
                placeholder={
                  field.placeholder || `Enter ${field.label.toLowerCase()}`
                }
              />
            )}
          </div>
        ))}

        {/* Help link */}
        {credConfig.helpUrl && (
          <a
            href={credConfig.helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600 hover:underline flex items-center space-x-1"
          >
            <HelpCircle className="w-3 h-3" />
            <span>View {currentProvider.name} documentation</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}

        {/* Action buttons */}
        <div className="flex space-x-2 pt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => {
              setShowCredentialForm(false);
              setCurrentProvider(null);
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCredentialConnect}
            disabled={isConnecting}
            className="flex-1"
            style={{ backgroundColor: currentProvider.color }}
          >
            {isConnecting ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Key className="w-4 h-4 mr-2" />
            )}
            Connect {currentProvider.name}
          </Button>
        </div>
      </div>
    );
  };

  const renderProviderCard = (provider) => {
    const status = getAccountStatus(provider.id);
    const account = paymentAccounts.find((acc) => acc.provider === provider.id);
    const providerIsOAuth = isOAuthProvider(provider.id);
    const providerIsCredential = isCredentialProvider(provider.id);
    const providerIsManual = isManualProvider(provider.id);
    const isConnectable =
      providerIsOAuth || providerIsCredential || providerIsManual;

    // Get connection type label
    const getConnectionLabel = () => {
      if (providerIsOAuth) return "OAuth";
      if (providerIsCredential) return "API Keys";
      if (providerIsManual) return "Manual";
      return "N/A";
    };

    return (
      <Card key={provider.id} className="relative">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${provider.bgColor}`}
              >
                <CreditCard className={`w-5 h-5 ${provider.textColor}`} />
              </div>
              <div>
                <h3 className="font-semibold">{provider.name}</h3>
                <p className="text-sm text-gray-500 line-clamp-1">
                  {provider.description}
                </p>
              </div>
            </div>

            {/* Status Badge */}
            {status === PAYMENT_ACCOUNT_STATUS.CONNECTED && (
              <Badge className="bg-green-100 text-green-800">
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            )}
            {status === "error" && (
              <Badge variant="destructive">
                <AlertCircle className="w-3 h-3 mr-1" />
                Error
              </Badge>
            )}
            {status === PAYMENT_ACCOUNT_STATUS.DISCONNECTED &&
              !isConnectable && (
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-600"
                >
                  Coming Soon
                </Badge>
              )}
          </div>

          {/* Account Info */}
          {account && status === PAYMENT_ACCOUNT_STATUS.CONNECTED && (
            <div className="mb-3 p-2 bg-gray-50 rounded text-sm">
              <p>
                <strong>Account:</strong>{" "}
                {account.account_info?.account_name ||
                  account.account_info?.email ||
                  "Connected"}
              </p>
              <p>
                <strong>Connected:</strong>{" "}
                {new Date(account.connected_at).toLocaleDateString()}
              </p>
              {account.mode && (
                <p>
                  <strong>Mode:</strong>{" "}
                  <Badge variant="outline" className="text-xs">
                    {account.mode === "live" ? "Live" : "Test"}
                  </Badge>
                </p>
              )}
            </div>
          )}

          {/* Connection type info for disconnected providers */}
          {status === PAYMENT_ACCOUNT_STATUS.DISCONNECTED && isConnectable && (
            <div className="mb-3 p-2 bg-blue-50 rounded text-sm text-blue-700 flex items-start space-x-2">
              {providerIsOAuth ? (
                <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
              ) : (
                <Key className="w-4 h-4 mt-0.5 flex-shrink-0" />
              )}
              <div>
                <p className="font-medium">
                  {providerIsOAuth
                    ? "Secure OAuth Connection"
                    : "API Key Connection"}
                </p>
                <p className="text-xs">
                  {providerIsOAuth
                    ? `Connect securely through ${provider.name}'s official OAuth system.`
                    : `Enter your ${provider.name} API credentials to connect.`}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-2">
            {status === PAYMENT_ACCOUNT_STATUS.CONNECTED ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDisconnect(provider.id)}
                  disabled={isConnecting}
                  className="flex-1"
                >
                  {isConnecting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Disconnect
                </Button>
                {provider.dashboardUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(provider.dashboardUrl, "_blank")}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                )}
              </>
            ) : (
              <Button
                onClick={() => handleConnect(provider.id)}
                disabled={isConnecting || !isConnectable}
                className={`flex-1 ${provider.isDefault ? provider.buttonColor + " text-white" : ""}`}
                style={{
                  backgroundColor: !provider.isDefault
                    ? provider.color
                    : undefined,
                  color: "white",
                }}
              >
                {isConnecting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : providerIsOAuth ? (
                  <Shield className="w-4 h-4 mr-2" />
                ) : (
                  <Key className="w-4 h-4 mr-2" />
                )}
                {!isConnectable
                  ? "Coming Soon"
                  : providerIsOAuth
                    ? "Connect with OAuth"
                    : "Enter Credentials"}
              </Button>
            )}
          </div>

          {/* Integration info */}
          {!isConnectable && (
            <p className="text-xs text-gray-500 mt-2 text-center">
              Integration coming in future updates
            </p>
          )}
        </CardContent>
      </Card>
    );
  };

  // Get providers to show - if selectedProvider is specified, show only that one
  const providersToShow = selectedProvider
    ? [PAYMENT_PROVIDERS_CONFIG.find((p) => p.id === selectedProvider)].filter(
        (provider) => Boolean(provider) && isFrontendVisibleProvider(provider),
      )
    : getFrontendVisibleProviders();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5" />
                <span>
                  {showCredentialForm && currentProvider
                    ? `Connect ${currentProvider.name}`
                    : "Connect Payment Providers"}
                </span>
              </DialogTitle>
              <DialogDescription>
                {showCredentialForm
                  ? `Enter your ${currentProvider?.name || "provider"} API credentials to connect your account.`
                  : "Connect your payment provider accounts to start receiving payments from customers."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="text-sm text-red-700">{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError("")}
                className="ml-auto"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Credential Form or Provider List */}
          {showCredentialForm ? (
            renderCredentialForm()
          ) : (
            <>
              {/* Loading State */}
              {isLoading && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin mr-2" />
                  <span>Loading payment accounts...</span>
                </div>
              )}

              {/* Provider Cards */}
              {!isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {providersToShow.map((provider) =>
                    renderProviderCard(provider),
                  )}
                </div>
              )}

              {/* Help Section */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold mb-2">How it works:</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li className="flex items-start space-x-2">
                    <Shield className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
                    <span>
                      <strong>API setup:</strong> Add your provider credentials
                      to connect your account securely
                    </span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <Key className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                    <span>
                      <strong>Credential providers:</strong> Your keys are
                      encrypted and stored securely
                    </span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
                    <span>
                      Customers can pay using their preferred payment methods
                    </span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-green-600 flex-shrink-0" />
                    <span>
                      You receive payments directly in your connected accounts
                    </span>
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
