"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar,
  Video,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useOAuthStore from "@/stores/oauthStore";
import { OAUTH_PLATFORMS } from "@/lib/services/client/vendor-oauth-service";
import { cn } from "@/lib/utils";

export default function OAuthStatusBadge() {
  const [openModal, setOpenModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { getTokenStatus, refreshToken, deleteToken, checkValidToken } =
    useOAuthStore();

  const platforms = [
    {
      id: OAUTH_PLATFORMS.GOOGLE,
      name: "Google Calendar",
      icon: <Calendar className="w-5 h-5" />,
      color: "bg-blue-100 text-blue-600 hover:bg-blue-200",
      badgeColor: "bg-blue-500",
    },
    {
      id: OAUTH_PLATFORMS.ZOOM,
      name: "Zoom",
      icon: <Video className="w-5 h-5" />,
      color: "bg-purple-100 text-purple-600 hover:bg-purple-200",
      badgeColor: "bg-purple-500",
    },
  ];

  const connectedPlatforms = platforms.filter((platform) => {
    const status = getTokenStatus(platform.id);
    return status.hasToken;
  });

  if (connectedPlatforms.length === 0) return null;

  const handleOpenModal = (platform) => {
    setSelectedPlatform(platform);
    setOpenModal(true);
  };

  const handleRefresh = async (platformId, event) => {
    event?.stopPropagation();
    setRefreshing(true);
    try {
      await refreshToken(platformId);
      await checkValidToken(platformId);
    } finally {
      setRefreshing(false);
    }
  };

  const handleDisconnect = async () => {
    await deleteToken(selectedPlatform.id);
    setOpenModal(false);
  };

  const renderStatusBadge = (platform) => {
    const status = getTokenStatus(platform.id);
    const isExpired = status.isExpired;
    const isValid = status.isValid;

    return (
      <div className="relative">
        <button
          onClick={() => handleOpenModal(platform)}
          className={cn(
            "p-2 rounded-full transition-colors relative group",
            platform.color
          )}
          aria-label={`${platform.name} connection status`}
        >
          {platform.icon}

          {/* Status indicator dot */}
          <span
            className={cn(
              "absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white",
              isValid ? platform.badgeColor : "bg-red-500"
            )}
          />
        </button>

        {/* Refresh button that appears on hover */}
        <button
          onClick={(e) => handleRefresh(platform.id, e)}
          disabled={refreshing}
          className={cn(
            "absolute -bottom-2 -right-2 p-1 rounded-full bg-white shadow-sm transition-opacity",
            "opacity-0 group-hover:opacity-100 hover:bg-gray-100",
            "flex items-center justify-center"
          )}
        >
          <RefreshCw
            className={cn(
              "w-3 h-3 text-gray-600",
              refreshing ? "animate-spin" : ""
            )}
          />
        </button>
      </div>
    );
  };

  const renderModalContent = () => {
    if (!selectedPlatform) return null;
    const status = getTokenStatus(selectedPlatform.id);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "p-2 rounded-full",
                selectedPlatform.color.replace("hover:bg", "bg")
              )}
            >
              {selectedPlatform.icon}
            </div>
            <h3 className="font-medium">{selectedPlatform.name}</h3>
          </div>
          <span
            className={cn(
              "px-2 py-1 text-xs rounded flex items-center gap-1",
              status.isValid
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            )}
          >
            {status.isValid ? (
              <>
                <CheckCircle className="w-3 h-3" />
                <span>Connected</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3 h-3" />
                <span>Not Connected</span>
              </>
            )}
          </span>
        </div>

        <div className="space-y-2 text-sm">
          {status.expiresAt && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Expires:</span>
              <span>{new Date(status.expiresAt).toLocaleString()}</span>
              {status.isExpired && (
                <span className="text-red-500 text-xs">(Expired)</span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Auto-refresh:</span>
            <span>
              {status.hasRefreshToken ? "Available" : "Not available"}
            </span>
          </div>
        </div>

        <div className="flex gap-2 pt-4">
          <Button
            variant="outline"
            onClick={() => handleRefresh(selectedPlatform.id)}
            disabled={!status.hasRefreshToken || refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw
              className={cn("w-4 h-4", refreshing ? "animate-spin" : "")}
            />
            <span>Refresh Token</span>
          </Button>
          <Button variant="destructive" onClick={handleDisconnect}>
            Disconnect
          </Button>
        </div>
      </div>
    );
  };

  // Auto-refresh tokens every 5 minutes
  useEffect(() => {
    if (connectedPlatforms.length === 0) return;
    const interval = setInterval(() => {
      connectedPlatforms.forEach(async (platform) => {
        await refreshToken(platform.id);
        await checkValidToken(platform.id);
      });
    }, 5 * 60 * 1000); // 5 minutes
    return () => clearInterval(interval);
  }, [connectedPlatforms.length]);

  return (
    <>
      <div className="flex gap-3">
        {connectedPlatforms.map((platform) => (
          <React.Fragment key={platform.id}>
            {renderStatusBadge(platform)}
          </React.Fragment>
        ))}
      </div>

      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Connection Details</DialogTitle>
          </DialogHeader>
          {renderModalContent()}
        </DialogContent>
      </Dialog>
    </>
  );
}
