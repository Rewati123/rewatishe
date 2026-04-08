/**
 * Shiprocket Connection Component
 * Component for connecting and managing Shiprocket integration
 */

"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Truck,
  Package,
  MapPin,
  Link as LinkIcon,
} from "lucide-react";
import { toast } from "sonner";

export default function ShiprocketConnection({ status, onConnectionChange }) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");

  const handleConnect = async (e) => {
    e.preventDefault();
    setError("");
    setIsConnecting(true);

    try {
      const response = await fetch("/api/vendor/shipping/shiprocket/connect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to connect");
      }

      toast.success("Shiprocket connected successfully!");
      setShowForm(false);
      setFormData({ email: "", password: "" });

      // Refresh status
      if (onConnectionChange) {
        onConnectionChange();
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (
      !confirm(
        "Are you sure you want to disconnect Shiprocket? This will disable Shiprocket shipping for your orders.",
      )
    ) {
      return;
    }

    setIsDisconnecting(true);

    try {
      const response = await fetch(
        "/api/vendor/shipping/shiprocket/disconnect",
        {
          method: "DELETE",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to disconnect");
      }

      toast.success("Shiprocket disconnected successfully");

      // Refresh status
      if (onConnectionChange) {
        onConnectionChange();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Truck className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <CardTitle className="text-xl">Shiprocket</CardTitle>
              <CardDescription className="mt-1">
                Effortlessly ship your orders and enjoy a streamlined shipping
                process for your business.
              </CardDescription>
            </div>
          </div>
          {status?.connected && (
            <Badge variant="success" className="bg-green-100 text-green-800">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Connected
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {status?.connected ? (
          <>
            {/* Connected State */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Package className="w-4 h-4" />
                    <span>Company ID</span>
                  </div>
                  <p className="font-semibold">
                    {status.config?.company_id || "N/A"}
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <MapPin className="w-4 h-4" />
                    <span>Pickup Location</span>
                  </div>
                  <p className="font-semibold">
                    {status.config?.pickup_location_id
                      ? "Configured"
                      : "Not Set"}
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <LinkIcon className="w-4 h-4" />
                    <span>Email</span>
                  </div>
                  <p className="font-semibold text-sm">
                    {status.config?.email}
                  </p>
                </div>
              </div>

              {status.config?.last_sync_at && (
                <p className="text-sm text-gray-600">
                  Last synced:{" "}
                  {new Date(status.config.last_sync_at).toLocaleString()}
                </p>
              )}

              <div className="pt-4 border-t">
                <Button
                  variant="destructive"
                  onClick={handleDisconnect}
                  disabled={isDisconnecting}
                >
                  {isDisconnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Disconnecting...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-2" />
                      Disconnect Shiprocket
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Not Connected State */}
            {!showForm ? (
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2">Features:</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Access to 17+ courier partners</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Automated shipping label generation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Real-time tracking and updates</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Lowest shipping rates guaranteed</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>COD remittance and NDR management</span>
                    </li>
                  </ul>
                </div>

                <Alert>
                  <AlertDescription>
                    You'll need your Shiprocket account credentials to connect.
                    Don't have an account?{" "}
                    <a
                      href="https://www.shiprocket.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Sign up here
                    </a>
                  </AlertDescription>
                </Alert>

                <Button onClick={() => setShowForm(true)} className="w-full">
                  Connect Shiprocket Account
                </Button>
              </div>
            ) : (
              <form onSubmit={handleConnect} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Shiprocket Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                    disabled={isConnecting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Shiprocket Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required
                    disabled={isConnecting}
                  />
                  <p className="text-xs text-gray-600">
                    Your credentials are securely encrypted and stored.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowForm(false);
                      setError("");
                      setFormData({ email: "", password: "" });
                    }}
                    disabled={isConnecting}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isConnecting}
                    className="flex-1"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      "Connect"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
