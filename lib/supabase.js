import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Single instance for browser
let _supabaseInstance = null;

/**
 * Creates a disabled client when Supabase is not configured
 */
function createDisabledClient(reason = "Supabase is not configured") {
  const makeError = (method) => new Error(`${reason}. Cannot ${method}.`);

  const chainable = {
    select: async () => {
      throw makeError("select");
    },
    insert: async () => {
      throw makeError("insert");
    },
    upsert: async () => {
      throw makeError("upsert");
    },
    update: async () => {
      throw makeError("update");
    },
    delete: async () => {
      throw makeError("delete");
    },
    eq: () => chainable,
    or: () => chainable,
    order: () => chainable,
    limit: () => chainable,
    in: () => chainable,
    single: async () => {
      throw makeError("single");
    },
    maybeSingle: async () => {
      throw makeError("maybeSingle");
    },
  };

  return {
    from: () => chainable,
    rpc: async () => {
      throw makeError("rpc");
    },
    auth: {
      getSession: async () => ({
        data: { session: null },
        error: { message: reason },
      }),
      getUser: async () => ({
        data: { user: null },
        error: { message: reason },
      }),
      refreshSession: async () => ({
        data: { session: null },
        error: { message: reason },
      }),
      signOut: async () => ({ error: { message: reason } }),
    },
  };
}

/**
 * Get or create the browser Supabase client (singleton)
 */
export const supabase = (() => {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "Supabase environment variables missing; using disabled client."
      );
    }
    return createDisabledClient();
  }

  if (!_supabaseInstance) {
    _supabaseInstance = createBrowserClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: "pkce",
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage:
          typeof window !== "undefined" ? window.localStorage : undefined,
      },
      global: {
        headers: {
          "X-Client-Info": "sheconomy-app",
        },
      },
    });

    if (process.env.NODE_ENV === "development") {
      console.log("[Supabase] Browser client initialized");
    }
  }

  return _supabaseInstance;
})();

/**
 * Auth utilities for common authentication tasks
 */
export const authUtils = {
  /**
   * Get current authenticated user with timeout
   */
  async getCurrentUser(timeoutMs = 5000) {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Auth timeout")), timeoutMs)
      );

      const authPromise = supabase.auth.getUser();
      const {
        data: { user },
        error,
      } = await Promise.race([authPromise, timeoutPromise]);

      if (error) {
        return { user: null, error: error.message || "Auth error" };
      }

      return { user, error: null };
    } catch (error) {
      console.error("Auth error:", error);
      return { user: null, error: error.message };
    }
  },

  /**
   * Get current session with timeout
   */
  async getCurrentSession(timeoutMs = 5000) {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Session timeout")), timeoutMs)
      );

      const sessionPromise = supabase.auth.getSession();
      const {
        data: { session },
        error,
      } = await Promise.race([sessionPromise, timeoutPromise]);

      if (error) {
        return { session: null, error: error.message };
      }

      return { session, error: null };
    } catch (error) {
      console.error("Session error:", error);
      return { session: null, error: error.message };
    }
  },

  /**
   * Check if session is valid (not expired)
   */
  isSessionValid(session) {
    if (!session?.expires_at) return false;

    const expiresAt = new Date(session.expires_at * 1000);
    const now = new Date();
    const timeUntilExpiry = expiresAt.getTime() - now.getTime();

    // Valid if expires in more than 5 minutes
    return timeUntilExpiry > 5 * 60 * 1000;
  },

  /**
   * Refresh the current session
   */
  async refreshSession() {
    try {
      const { data, error } = await supabase.auth.refreshSession();

      if (error) {
        console.error("Session refresh failed:", error);
        return { session: null, error: error.message };
      }

      if (process.env.NODE_ENV === "development") {
        console.log("Session refreshed successfully");
      }

      return { session: data.session, error: null };
    } catch (error) {
      console.error("Session refresh error:", error);
      return { session: null, error: error.message };
    }
  },
};

// Export aliases for compatibility
export const supabaseBrowser = supabase;
export const createBrowserSupabaseClient = () => supabase;
export const getSupabaseBrowserClient = () => supabase;
