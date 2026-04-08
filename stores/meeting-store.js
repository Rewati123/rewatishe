/**
 * Meeting Store (Updated)
 *
 * Zustand store combining meetings, participants, and chat services.
 * Uses updated services with success/error response pattern.
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

// Import updated services
import { meetingsService } from "@/lib/services/meeting-service";
import { participantsService } from "@/lib/services/meeting-participants-service";
import { chatService } from "@/lib/services/meeting-chat-service";

const useMeetingStore = create(
  devtools(
    immer(
      persist(
        (set, get) => ({
          // ============================================
          // STATE
          // ============================================

          // Current meeting
          currentMeeting: null,
          currentMeetingId: null,

          // Meetings list
          meetings: [],
          upcomingMeetings: [],

          // Participants
          participants: [],
          participantCount: 0,

          // Chat messages
          messages: [],
          unreadCount: 0,
          currentRoomId: null,

          // UI State
          isLoading: false,
          error: null,

          // User state
          userId: null,
          isHost: false,

          // ============================================
          // MEETING ACTIONS
          // ============================================

          /**
           * Create a new meeting
           */
          createMeeting: async (hostId, opts) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.createMeeting(hostId, opts);

            if (result.success) {
              set((state) => {
                state.meetings.unshift(result.data);
                state.currentMeeting = result.data;
                state.currentMeetingId = result.data.id;
                state.isHost = true;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load meeting by ID
           */
          loadMeeting: async (meetingId) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.getMeetingById(meetingId);

            if (result.success) {
              set((state) => {
                state.currentMeeting = result.data;
                state.currentMeetingId = result.data.id;
                state.isHost = result.data.host_id === state.userId;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load meeting by room ID
           */
          loadMeetingByRoomId: async (roomId) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.getMeetingByRoomId(roomId);

            if (result.success) {
              set((state) => {
                state.currentMeeting = result.data;
                state.currentMeetingId = result.data.id;
                state.isHost = result.data.host_id === state.userId;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load meeting by code
           */
          loadMeetingByCode: async (meetingCode) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.getMeetingByCode(meetingCode);

            if (result.success) {
              set((state) => {
                state.currentMeeting = result.data;
                state.currentMeetingId = result.data.id;
                state.isHost = result.data.host_id === state.userId;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Start the current meeting
           */
          startMeeting: async () => {
            const { currentMeetingId, userId } = get();
            if (!currentMeetingId) throw new Error("No meeting loaded");

            set({ isLoading: true, error: null });

            const result = await meetingsService.startMeeting(
              currentMeetingId,
              userId,
            );

            if (result.success) {
              set((state) => {
                state.currentMeeting = result.data;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * End the current meeting
           */
          endMeeting: async () => {
            const { currentMeetingId, userId } = get();
            if (!currentMeetingId) throw new Error("No meeting loaded");

            set({ isLoading: true, error: null });

            const result = await meetingsService.endMeeting(
              currentMeetingId,
              userId,
            );

            if (result.success) {
              set((state) => {
                state.currentMeeting = result.data;
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load user's meetings
           */
          loadUserMeetings: async (userId, opts = {}) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.listUserMeetings(userId, opts);

            if (result.success) {
              set({ meetings: result.data, isLoading: false });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load upcoming meetings
           */
          loadUpcomingMeetings: async (userId, limit) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.listUpcomingMeetings(
              userId,
              limit,
            );

            if (result.success) {
              set({ upcomingMeetings: result.data, isLoading: false });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Update a meeting
           */
          updateMeeting: async (meetingId, hostId, updates) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.updateMeeting(
              meetingId,
              hostId,
              updates,
            );

            if (result.success) {
              set((state) => {
                const index = state.meetings.findIndex(
                  (m) => m.id === meetingId,
                );
                if (index !== -1) {
                  state.meetings[index] = result.data;
                }
                if (state.currentMeetingId === meetingId) {
                  state.currentMeeting = result.data;
                }
                state.isLoading = false;
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Delete a meeting
           */
          deleteMeeting: async (meetingId, hostId) => {
            set({ isLoading: true, error: null });

            const result = await meetingsService.deleteMeeting(
              meetingId,
              hostId,
            );

            if (result.success) {
              set((state) => {
                state.meetings = state.meetings.filter(
                  (m) => m.id !== meetingId,
                );
                state.upcomingMeetings = state.upcomingMeetings.filter(
                  (m) => m.id !== meetingId,
                );
                if (state.currentMeetingId === meetingId) {
                  state.currentMeeting = null;
                  state.currentMeetingId = null;
                }
                state.isLoading = false;
              });
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          // ============================================
          // PARTICIPANT ACTIONS
          // ============================================

          /**
           * Join meeting as participant
           */
          joinMeeting: async (meetingId, userId, isHost = false) => {
            set({ isLoading: true, error: null });

            const participantResult = await participantsService.addParticipant(
              meetingId,
              userId,
              { isHost },
            );

            if (!participantResult.success) {
              set({ error: participantResult.error, isLoading: false });
              throw new Error(participantResult.error);
            }

            // Load participants and count
            const [participantsResult, countResult] = await Promise.all([
              participantsService.listParticipants(meetingId),
              participantsService.getParticipantCount(meetingId),
            ]);

            if (participantsResult.success && countResult.success) {
              set((state) => {
                state.participants = participantsResult.data;
                state.participantCount = countResult.data;
                state.userId = userId;
                state.isHost = isHost;
                state.isLoading = false;
              });
              return participantResult.data;
            } else {
              set({
                error: participantsResult.error || countResult.error,
                isLoading: false,
              });
              throw new Error(participantsResult.error || countResult.error);
            }
          },

          /**
           * Leave meeting
           */
          leaveMeeting: async () => {
            const { currentMeetingId, userId } = get();
            if (!currentMeetingId || !userId) return;

            set({ isLoading: true, error: null });

            const result = await participantsService.removeParticipant(
              currentMeetingId,
              userId,
            );

            if (result.success) {
              // Refresh participants
              const [participantsResult, countResult] = await Promise.all([
                participantsService.listParticipants(currentMeetingId),
                participantsService.getParticipantCount(currentMeetingId),
              ]);

              if (participantsResult.success && countResult.success) {
                set((state) => {
                  state.participants = participantsResult.data;
                  state.participantCount = countResult.data;
                  state.isLoading = false;
                });
              }
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load participants for current meeting
           */
          loadParticipants: async () => {
            const { currentMeetingId } = get();
            if (!currentMeetingId) return;

            set({ isLoading: true, error: null });

            const [participantsResult, countResult] = await Promise.all([
              participantsService.listParticipants(currentMeetingId),
              participantsService.getParticipantCount(currentMeetingId),
            ]);

            if (participantsResult.success && countResult.success) {
              set({
                participants: participantsResult.data,
                participantCount: countResult.data,
                isLoading: false,
              });
              return participantsResult.data;
            } else {
              set({
                error: participantsResult.error || countResult.error,
                isLoading: false,
              });
              throw new Error(participantsResult.error || countResult.error);
            }
          },

          /**
           * Update participant media status
           */
          updateMediaStatus: async (status) => {
            const { currentMeetingId, userId } = get();
            if (!currentMeetingId || !userId) return;

            const result = await participantsService.updateParticipantStatus(
              currentMeetingId,
              userId,
              status,
            );

            if (result.success) {
              set((state) => {
                const index = state.participants.findIndex(
                  (p) => p.user_id === userId,
                );
                if (index !== -1) {
                  state.participants[index] = {
                    ...state.participants[index],
                    ...result.data,
                  };
                }
              });
              return result.data;
            } else {
              set({ error: result.error });
              throw new Error(result.error);
            }
          },

          /**
           * Add participant to local state (for real-time updates)
           */
          addParticipantToState: (participant) => {
            set((state) => {
              const exists = state.participants.find(
                (p) => p.user_id === participant.user_id,
              );
              if (!exists) {
                state.participants.push(participant);
                state.participantCount += 1;
              }
            });
          },

          /**
           * Remove participant from local state (for real-time updates)
           */
          removeParticipantFromState: (userId) => {
            set((state) => {
              state.participants = state.participants.filter(
                (p) => p.user_id !== userId,
              );
              state.participantCount = Math.max(0, state.participantCount - 1);
            });
          },

          // ============================================
          // CHAT ACTIONS
          // ============================================

          /**
           * Send a chat message to the current room.
           * Passes room_id so the message is scoped to the room.
           */
          sendMessage: async (messageText, opts = {}) => {
            const { currentMeetingId, currentRoomId, userId } = get();
            if (!currentMeetingId || !userId) {
              throw new Error("No active meeting or user");
            }

            const result = await chatService.saveMessage(
              currentMeetingId,
              userId,
              messageText,
              { ...opts, roomId: currentRoomId || undefined },
            );

            if (result.success) {
              set((state) => {
                // Avoid duplicates (optimistic update may have already added it)
                const exists = state.messages.find(
                  (m) => m.id === result.data.id,
                );
                if (!exists) state.messages.push(result.data);
              });
              return result.data;
            } else {
              set({ error: result.error });
              throw new Error(result.error);
            }
          },

          /**
           * Load chat messages by meeting_id.
           */
          loadMessages: async (opts = {}) => {
            const { currentMeetingId } = get();
            if (!currentMeetingId) return;

            set({ isLoading: true, error: null });

            const result = await chatService.fetchMessages(
              currentMeetingId,
              opts,
            );

            if (result.success) {
              set({
                messages: result.data,
                unreadCount: 0,
                isLoading: false,
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Load chat messages scoped to a room_id (preferred for room-based chat).
           * @param {string} [roomId] - defaults to currentRoomId from state
           */
          loadMessagesByRoom: async (roomId, opts = {}) => {
            const rid = roomId || get().currentRoomId;
            if (!rid) return;

            set({ isLoading: true, error: null });

            const result = await chatService.fetchMessagesByRoomId(rid, opts);

            if (result.success) {
              set({
                messages: result.data,
                unreadCount: 0,
                isLoading: false,
              });
              return result.data;
            } else {
              set({ error: result.error, isLoading: false });
              throw new Error(result.error);
            }
          },

          /**
           * Delete a message
           */
          deleteMessage: async (messageId) => {
            const { userId } = get();
            if (!userId) return;

            const result = await chatService.deleteMessage(messageId, userId);

            if (result.success) {
              set((state) => {
                const index = state.messages.findIndex(
                  (m) => m.id === messageId,
                );
                if (index !== -1) {
                  state.messages[index].is_deleted = true;
                }
              });
            } else {
              set({ error: result.error });
              throw new Error(result.error);
            }
          },

          /**
           * Add message to local state (for real-time updates)
           */
          addMessageToState: (message) => {
            set((state) => {
              const exists = state.messages.find((m) => m.id === message.id);
              if (!exists) {
                state.messages.push(message);
                if (typeof document !== "undefined" && document.hidden) {
                  state.unreadCount += 1;
                }
              }
            });
          },

          /**
           * Mark messages as read
           */
          markMessagesRead: () => {
            set({ unreadCount: 0 });
          },

          // ============================================
          // UTILITY ACTIONS
          // ============================================

          /**
           * Set current user
           */
          setUser: (userId) => {
            set({ userId });
          },

          /**
           * Set current room (call when entering a meeting room).
           * @param {string} roomId
           */
          setCurrentRoom: (roomId) => {
            set({ currentRoomId: roomId });
          },

          /**
           * Clear current meeting
           */
          clearCurrentMeeting: () => {
            set({
              currentMeeting: null,
              currentMeetingId: null,
              currentRoomId: null,
              participants: [],
              participantCount: 0,
              messages: [],
              unreadCount: 0,
              isHost: false,
            });
          },

          /**
           * Clear error
           */
          clearError: () => {
            set({ error: null });
          },

          /**
           * Reset entire store
           */
          reset: () => {
            set({
              currentMeeting: null,
              currentMeetingId: null,
              currentRoomId: null,
              meetings: [],
              upcomingMeetings: [],
              participants: [],
              participantCount: 0,
              messages: [],
              unreadCount: 0,
              isLoading: false,
              error: null,
              userId: null,
              isHost: false,
            });
          },
        }),
        {
          name: "meeting-storage",
          partialize: (state) => ({
            userId: state.userId,
            currentMeetingId: state.currentMeetingId,
          }),
        },
      ),
    ),
    { name: "MeetingStore" },
  ),
);

export default useMeetingStore;
