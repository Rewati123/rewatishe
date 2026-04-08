"use client";

import { useEffect } from "react";
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";
import { useCartActions } from "@/stores/orders/cartStore";

/**
 * Cart Authentication Listener Component
 *
 * Handles cart synchronization when user authentication state changes
 * - Merges guest cart to user cart on sign-in
 * - Resets cart on sign-out to guest state
 */
export default function CartAuthListener() {
  const { handleUserAuthenticated, resetCart } = useCartActions();

  useEffect(() => {
    console.log("🛒 CartAuthListener: Setting up auth event listeners");

    // Handle user sign-in (including guest-to-authenticated transitions)
    const unsubscribeSignIn = authEventBus.on(
      AUTH_EVENTS.SIGNED_IN,
      async (eventData) => {
        console.log("🛒 CartAuthListener: User signed in", {
          userId: eventData.user?.id,
          wasGuest: eventData.wasGuest,
          timestamp: eventData.timestamp,
        });

        if (eventData.user?.id) {
          try {
            await handleUserAuthenticated(eventData.user.id);
            console.log(
              "🛒 CartAuthListener: Cart authentication handled successfully"
            );
          } catch (error) {
            console.error(
              "🛒 CartAuthListener: Error handling user authentication",
              error
            );
          }
        }
      },
      { priority: 100 } // High priority to handle cart before other features
    );

    // Handle user sign-out
    const unsubscribeSignOut = authEventBus.on(
      AUTH_EVENTS.SIGNED_OUT,
      async (eventData) => {
        console.log("🛒 CartAuthListener: User signed out", {
          previousUserId: eventData.previousUser?.id,
          timestamp: eventData.timestamp,
        });

        try {
          resetCart();
          console.log("🛒 CartAuthListener: Cart reset for guest mode");
        } catch (error) {
          console.error("🛒 CartAuthListener: Error resetting cart", error);
        }
      },
      { priority: 100 } // High priority to reset cart before other cleanup
    );

    // Handle guest-to-authenticated transition (specific case)
    const unsubscribeGuestToAuth = authEventBus.on(
      AUTH_EVENTS.GUEST_TO_AUTHENTICATED,
      async (eventData) => {
        console.log("🛒 CartAuthListener: Guest converted to authenticated", {
          userId: eventData.user?.id,
          timestamp: eventData.timestamp,
        });

        // This will trigger the merge functionality
        if (eventData.user?.id) {
          try {
            await handleUserAuthenticated(eventData.user.id);
            console.log("🛒 CartAuthListener: Guest cart merged successfully");
          } catch (error) {
            console.error(
              "🛒 CartAuthListener: Error merging guest cart",
              error
            );
          }
        }
      },
      { priority: 100 }
    );

    // Cleanup listeners on unmount
    return () => {
      console.log("🛒 CartAuthListener: Cleaning up auth event listeners");
      unsubscribeSignIn();
      unsubscribeSignOut();
      unsubscribeGuestToAuth();
    };
  }, [handleUserAuthenticated, resetCart]);

  // This is a utility component, no render needed
  return null;
}
