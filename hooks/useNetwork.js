"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import followService, {
  normalizeUser,
} from "@/lib/services/community/follow-service";
import { connectionService } from "@/lib/services/community/connection-service";
import useAuthStore from "@/stores/authStore";
import useProfileStore from "@/stores/profilesStore";

const SUGGESTIONS_PER_PAGE = 12;

/**
 * Custom hook for managing network data (following, followers, suggestions, etc.)
 * Centralizes all data fetching logic for the network/connections page
 */
export default function useNetwork() {
  const { profile } = useAuthStore();
  const { allProfiles, loadAllProfiles } = useProfileStore();

  // Data states
  const [followingList, setFollowingList] = useState([]);
  const [followersList, setFollowersList] = useState([]);
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [peopleYouMayKnow, setPeopleYouMayKnow] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState([]);

  // Stats
  const [networkStats, setNetworkStats] = useState({
    connections: 0,
    following: 0,
    followers: 0,
    pages: 0,
    hashtags: 0,
    events: 0,
  });

  // Loading states
  const [loading, setLoading] = useState({
    invitations: true,
    suggestions: true,
    stats: true,
    sent: true,
    following: true,
    followers: true,
    loadingMore: false,
  });

  // Pagination
  const [suggestionsPage, setSuggestionsPage] = useState(0);
  const [hasMoreSuggestions, setHasMoreSuggestions] = useState(true);

  // Notifications
  const [notifications, setNotifications] = useState([]);

  const showNotification = useCallback((message, type = "success") => {
    const id = Date.now();
    setNotifications((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  /**
   * Fetch users the current user is following
   */
  const fetchFollowing = useCallback(async () => {
    if (!profile?.id) return;

    setLoading((prev) => ({ ...prev, following: true }));
    try {
      const result = await followService.getFollowing(profile.id);
      if (result.success) {
        setFollowingList(result.data || []);
        setNetworkStats((prev) => ({ ...prev, following: result.count || 0 }));
      } else {
        setFollowingList([]);
        setNetworkStats((prev) => ({ ...prev, following: 0 }));
      }
    } catch (error) {
      console.error("fetchFollowing error:", error);
      setFollowingList([]);
      setNetworkStats((prev) => ({ ...prev, following: 0 }));
    } finally {
      setLoading((prev) => ({ ...prev, following: false }));
    }
  }, [profile?.id]);

  /**
   * Fetch users following the current user
   */
  const fetchFollowers = useCallback(async () => {
    if (!profile?.id) return;

    setLoading((prev) => ({ ...prev, followers: true }));
    try {
      const result = await followService.getFollowers(profile.id);
      if (result.success) {
        setFollowersList(result.data || []);
        setNetworkStats((prev) => ({ ...prev, followers: result.count || 0 }));
      } else {
        setFollowersList([]);
        setNetworkStats((prev) => ({ ...prev, followers: 0 }));
      }
    } catch (error) {
      console.error("fetchFollowers error:", error);
      setFollowersList([]);
      setNetworkStats((prev) => ({ ...prev, followers: 0 }));
    } finally {
      setLoading((prev) => ({ ...prev, followers: false }));
    }
  }, [profile?.id]);

  /**
   * Fetch pending connection requests (sent & received)
   */
  const fetchPendingRequests = useCallback(async () => {
    if (!profile?.id) return;

    setLoading((prev) => ({ ...prev, invitations: true, sent: true }));
    try {
      const result = await connectionService.getPendingRequests();
      if (result.success) {
        // Map received invitations
        const received = (result.data.received || []).map((invite) => {
          const sender = invite.sender || {};
          return {
            id: invite.id,
            name: sender.full_name || "Unknown User",
            avatar: sender.avatar_url || null,
            headline: sender.headline || "",
            username: sender.username || "",
            is_verified: sender.is_verified || false,
            mutualConnections: 0,
            time: "recently",
            connectionData: invite,
            type: "received",
          };
        });
        setPendingInvitations(received);

        // Map sent requests
        const sent = (result.data.sent || []).map((invite) => {
          const receiver = invite.receiver || {};
          return {
            id: invite.id,
            name: receiver.full_name || "Unknown User",
            avatar: receiver.avatar_url || null,
            headline: receiver.headline || "",
            username: receiver.username || "",
            is_verified: receiver.is_verified || false,
            mutualConnections: 0,
            time: "recently",
            connectionData: invite,
            type: "sent",
          };
        });
        setSentRequests(sent);
      } else {
        showNotification("Failed to load invitations", "error");
      }
    } catch (error) {
      console.error("fetchPendingRequests error:", error);
      showNotification("Failed to load invitations", "error");
    } finally {
      setLoading((prev) => ({ ...prev, invitations: false, sent: false }));
    }
  }, [profile?.id, showNotification]);

  /**
   * Fetch connection stats
   */
  const fetchConnectionStats = useCallback(async () => {
    if (!profile?.id) return;

    setLoading((prev) => ({ ...prev, stats: true }));
    try {
      const result = await connectionService.getAcceptedConnectionsCount();
      if (result.success) {
        setNetworkStats((prev) => ({ ...prev, connections: result.data || 0 }));
      }
    } catch (error) {
      console.error("fetchConnectionStats error:", error);
    } finally {
      setLoading((prev) => ({ ...prev, stats: false }));
    }
  }, [profile?.id]);

  /**
   * Fetch all profiles for suggestions
   */
  const fetchAllProfiles = useCallback(
    async (page = 0, append = false) => {
      if (!profile?.id) return;

      if (append) {
        setLoading((prev) => ({ ...prev, loadingMore: true }));
      }

      const filters = {
        roles: ["U", "V"],
        gender: true, // true = female (ShEconomy is for women)
        applySuggestionFilters: false,
        page,
        limit: SUGGESTIONS_PER_PAGE,
      };

      const result = await loadAllProfiles(profile.id, filters);
      if (!result.success) {
        showNotification("Failed to load profiles", "error");
      } else {
        const fetchedCount = result.data?.length || 0;
        setHasMoreSuggestions(fetchedCount === SUGGESTIONS_PER_PAGE);
        setSuggestionsPage(page);
      }

      if (append) {
        setLoading((prev) => ({ ...prev, loadingMore: false }));
      }
    },
    [profile?.id, loadAllProfiles, showNotification]
  );

  /**
   * Load more profiles (pagination)
   */
  const loadMoreProfiles = useCallback(async () => {
    const nextPage = suggestionsPage + 1;
    await fetchAllProfiles(nextPage, true);
  }, [suggestionsPage, fetchAllProfiles]);

  /**
   * Fetch connection suggestions based on profiles
   */
  const fetchConnectionSuggestions = useCallback(async () => {
    if (!profile?.id || allProfiles.length === 0) return;

    setLoading((prev) => ({ ...prev, suggestions: true }));
    try {
      const historyResult = await connectionService.getAllConnectionHistory();
      if (!historyResult.success) throw new Error(historyResult.error);

      // Build set of users we've already contacted
      const contactedUserIds = new Set();
      historyResult.data.forEach((conn) => {
        if (conn.sender_id === profile.id) {
          contactedUserIds.add(conn.receiver_id);
        } else {
          contactedUserIds.add(conn.sender_id);
        }
      });

      // Filter and map suggestions
      const suggestionsWithMutuals = await Promise.all(
        allProfiles
          .filter((user) => user.id !== profile.id)
          .filter((user) => !contactedUserIds.has(user.id))
          .map(async (user) => {
            const mutualResult =
              await connectionService.getMutualConnectionsCount(user.id);
            return {
              id: user.id,
              name: user.full_name || "Unknown User",
              avatar: user.avatar_url || null,
              headline: user.headline || "",
              username: user.username || "",
              is_verified: user.is_verified || false,
              mutualConnections: {
                name: "",
                count: mutualResult.data || 0,
              },
              actionType: "connect",
            };
          })
      );

      setPeopleYouMayKnow(suggestionsWithMutuals);
    } catch (error) {
      console.error("fetchConnectionSuggestions error:", error);
      showNotification("Failed to load connection suggestions", "error");
    } finally {
      setLoading((prev) => ({ ...prev, suggestions: false }));
    }
  }, [profile?.id, allProfiles, showNotification]);

  /**
   * Generate AI-ranked suggestions
   */
  const generateAISuggestions = useCallback(
    (suggestions) => {
      if (!Array.isArray(suggestions) || suggestions.length === 0) {
        setAiSuggestions([]);
        return;
      }

      const norm = (val, max) =>
        Math.min(1, Math.max(0, (val || 0) / (max || 1)));
      const now = Date.now();

      const scored = suggestions.map((u) => {
        const sameIndustry =
          profile?.industry &&
          u?.industry &&
          profile.industry.toLowerCase() === (u.industry || "").toLowerCase()
            ? 1
            : 0;
        const sameLocation =
          profile?.location &&
          u?.location &&
          profile.location.toLowerCase() === (u.location || "").toLowerCase()
            ? 1
            : 0;
        const headline = (u?.headline || "").toLowerCase();
        const roleMatch = profile?.headline
          ? headline.includes(profile.headline.toLowerCase())
            ? 1
            : 0
          : 0;
        const followers = norm(u?.follower_count || 0, 1000);
        const mutuals = norm(u?.mutualConnections?.count || 0, 20);
        const verified = u?.is_verified ? 1 : 0;
        const lastSeen = u?.last_seen
          ? now - new Date(u.last_seen).getTime()
          : null;
        const recentActive =
          lastSeen != null ? (lastSeen < 1000 * 60 * 60 * 24 * 7 ? 1 : 0) : 0;

        const score =
          sameIndustry * 0.3 +
          sameLocation * 0.2 +
          roleMatch * 0.1 +
          followers * 0.15 +
          mutuals * 0.2 +
          verified * 0.03 +
          recentActive * 0.02;

        return { ...u, __aiScore: score };
      });

      const ranked = scored.sort(
        (a, b) => (b.__aiScore || 0) - (a.__aiScore || 0)
      );
      setAiSuggestions(ranked);
    },
    [profile?.industry, profile?.location, profile?.headline]
  );

  /**
   * Handle accepting a connection invitation
   */
  const handleAcceptInvitation = useCallback(
    async (invitation) => {
      try {
        const result = await connectionService.acceptConnectionRequest(
          invitation.connectionData.id
        );
        if (result.success) {
          setPendingInvitations((prev) =>
            prev.filter((inv) => inv.id !== invitation.id)
          );
          showNotification(`Connected with ${invitation.name}`);
          fetchConnectionSuggestions();
          fetchConnectionStats();
        } else {
          showNotification(
            result.error || "Failed to accept invitation",
            "error"
          );
        }
      } catch (error) {
        showNotification("Failed to accept invitation", "error");
      }
    },
    [fetchConnectionSuggestions, fetchConnectionStats, showNotification]
  );

  /**
   * Handle ignoring a connection invitation
   */
  const handleIgnoreInvitation = useCallback(
    async (invitation) => {
      try {
        const result = await connectionService.rejectConnectionRequest(
          invitation.connectionData.id
        );
        if (result.success) {
          setPendingInvitations((prev) =>
            prev.filter((inv) => inv.id !== invitation.id)
          );
          showNotification(`Invitation from ${invitation.name} ignored`);
          fetchConnectionSuggestions();
        } else {
          showNotification(
            result.error || "Failed to ignore invitation",
            "error"
          );
        }
      } catch (error) {
        showNotification("Failed to ignore invitation", "error");
      }
    },
    [fetchConnectionSuggestions, showNotification]
  );

  /**
   * Handle sending a connection request
   */
  const handleConnect = useCallback(
    async (user) => {
      try {
        const result = await connectionService.sendConnectionRequest(user.id);

        if (result.success) {
          // Update suggestion lists to show pending state
          const updatePending = (person) =>
            person.id === user.id
              ? { ...person, actionType: "pending" }
              : person;

          setPeopleYouMayKnow((prev) => prev.map(updatePending));
          setAiSuggestions((prev) => prev.map(updatePending));

          await fetchPendingRequests();
          showNotification(`Connection request sent to ${user.name}`);
        } else {
          showNotification(
            result.error || "Failed to send connection request",
            "error"
          );
        }
      } catch (error) {
        console.error("handleConnect error:", error);
        showNotification("Failed to send connection request", "error");
      }
    },
    [fetchPendingRequests, showNotification]
  );

  /**
   * Handle following a user
   */
  const handleFollow = useCallback(
    async (user) => {
      try {
        const result = await followService.followUser(user.id);
        if (result.success) {
          showNotification(`You are now following ${user.name}`);
          fetchFollowing();
        } else {
          showNotification(result.error || "Failed to follow user", "error");
        }
      } catch (error) {
        showNotification("Failed to follow user", "error");
      }
    },
    [fetchFollowing, showNotification]
  );

  /**
   * Handle removing a suggestion
   */
  const handleRemoveSuggestion = useCallback((user) => {
    setPeopleYouMayKnow((prev) =>
      prev.filter((person) => person.id !== user.id)
    );
    setAiSuggestions((prev) => prev.filter((person) => person.id !== user.id));
  }, []);

  // Initial data fetch when profile is available
  useEffect(() => {
    if (!profile?.id) return;

    fetchPendingRequests();
    fetchConnectionStats();
    fetchAllProfiles();
    fetchFollowing();
    fetchFollowers();
  }, [
    profile?.id,
    fetchPendingRequests,
    fetchConnectionStats,
    fetchAllProfiles,
    fetchFollowing,
    fetchFollowers,
  ]);

  // Fetch suggestions when profiles are loaded
  useEffect(() => {
    if (allProfiles.length > 0) {
      fetchConnectionSuggestions();
    }
  }, [allProfiles, fetchConnectionSuggestions]);

  // Generate AI suggestions when peopleYouMayKnow changes
  useEffect(() => {
    generateAISuggestions(peopleYouMayKnow);
  }, [peopleYouMayKnow, generateAISuggestions]);

  return {
    // Data
    followingList,
    followersList,
    pendingInvitations,
    sentRequests,
    peopleYouMayKnow,
    aiSuggestions,
    networkStats,

    // Loading states
    loading,

    // Pagination
    hasMoreSuggestions,
    loadMoreProfiles,

    // Notifications
    notifications,
    showNotification,
    removeNotification,

    // Actions
    handleAcceptInvitation,
    handleIgnoreInvitation,
    handleConnect,
    handleFollow,
    handleRemoveSuggestion,

    // Refresh functions
    refreshFollowing: fetchFollowing,
    refreshFollowers: fetchFollowers,
    refreshSuggestions: fetchConnectionSuggestions,
    refreshStats: fetchConnectionStats,
  };
}
