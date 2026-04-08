"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import useAuthStore from "@/stores/authStore";

export function usePresence() {
  const { user } = useAuthStore();
  const presenceChannelRef = useRef(null);
  const heartbeatRef = useRef(null);

  const updateLastSeen = async () => {
    if (!user) return;

    try {
      await supabase
        .from("profiles")
        .update({
          last_seen: new Date().toISOString(),
          is_online: true,
        })
        .eq("id", user.id);
    } catch (error) {
      console.error("Error updating last seen:", error);
    }
  };

  const setOffline = async () => {
    if (!user) return;

    try {
      await supabase
        .from("profiles")
        .update({ is_online: false })
        .eq("id", user.id);
    } catch (error) {
      console.error("Error setting offline:", error);
    }
  };

  const setupPresence = () => {
    if (!user) return;

    // Create presence channel
    const channel = supabase.channel("presence", {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    // Track user presence
    channel
      .on("presence", { event: "sync" }, () => {
        const presenceState = channel.presenceState();
        // console.log('Presence state synced:', presenceState);
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        // console.log("User joined:", key, newPresences);
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        // console.log("User left:", key, leftPresences);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // Track this user's presence
          channel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
            typing: false,
          });
        }
      });

    presenceChannelRef.current = channel;

    // Set up heartbeat to update last_seen every minute
    heartbeatRef.current = setInterval(() => {
      updateLastSeen();
    }, 60000); // 60 seconds

    // Update immediately
    updateLastSeen();
  };

  const cleanup = () => {
    if (presenceChannelRef.current) {
      presenceChannelRef.current.unsubscribe();
      presenceChannelRef.current = null;
    }

    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }

    // Set user offline when disconnecting
    setOffline();
  };

  useEffect(() => {
    if (user) {
      setupPresence();
    }

    // Cleanup on unmount or user change
    return cleanup;
  }, [user]);

  // Handle page visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updateLastSeen();
      } else {
        setOffline();
      }
    };

    // Handle beforeunload to set offline
    const handleBeforeUnload = () => {
      setOffline();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [user]);

  return {
    updateLastSeen,
    setOffline,
  };
}
