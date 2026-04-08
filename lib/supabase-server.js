/**
 * Server-side Supabase client utilities
 * For use in server components and server actions
 * Updated for @supabase/ssr package
 */

import { createServerClient as createSupabaseServerClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function createDisabledServerClient(reason = "Supabase is not configured") {
  const chainable = {
    select: () => chainable,
    eq: () => chainable,
    or: () => chainable,
    order: () => chainable,
    limit: () => chainable,
    in: () => chainable,
    single: () => Promise.reject(new Error(reason)),
    maybeSingle: () => Promise.reject(new Error(reason)),
  };
  return {
    from: () => chainable,
    auth: {
      getUser: async () => ({
        data: { user: null },
        error: { message: reason },
      }),
      getSession: async () => ({
        data: { session: null },
        error: { message: reason },
      }),
    },
  };
}

/**
 * Create a Supabase client for server components and API routes
 * This client respects Row Level Security (RLS) and user authentication
 * @returns {SupabaseClient}
 */
export async function createServerSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "Supabase environment variables are missing; returning disabled server client."
      );
    }
    return createDisabledServerClient();
  }

  // Dynamically import `next/headers` here so this module can be imported
  // in environments that don't support server-only imports (e.g. pages/)
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();

  return createSupabaseServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  });
}

/**
 * Get the current authenticated user from server context
 * @returns {Promise<{user: Object|null, error: string|null}>}
 */
export async function getServerUser() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      console.error("Server auth error:", error);
      return {
        user: null,
        error:
          error.message || (typeof error === "string" ? error : "Auth error"),
      };
    }

    if (!user) {
      return { user: null, error: "No authenticated user found" };
    }

    return { user, error: null };
  } catch (error) {
    console.error("Server user fetch error:", error);
    return { user: null, error: error.message };
  }
}

/**
 * Get the current session from server context
 * @returns {Promise<{session: Object|null, error: string|null}>}
 */
export async function getServerSession() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      console.error("Server session error:", error);
      return { session: null, error: error.message };
    }

    return { session, error: null };
  } catch (error) {
    console.error("Server session fetch error:", error);
    return { session: null, error: error.message };
  }
}

/**
 * Utility to ensure user is authenticated in server context
 * Throws an error if user is not authenticated
 * @returns {Promise<Object>} Authenticated user object
 * @throws {Error} If user is not authenticated
 */
export async function requireServerAuth() {
  const { user, error } = await getServerUser();

  if (error || !user) {
    console.error("Authentication required:", error);
    throw new Error("Authentication required: " + (error || "No user found"));
  }

  return user;
}

/**
 * Utility to check if user has specific role
 * @param {string} requiredRole - Role to check against
 * @returns {Promise<{user: Object, hasRole: boolean}>}
 * @throws {Error} If user is not authenticated
 */
export async function checkServerRole(requiredRole) {
  const user = await requireServerAuth();

  const supabase = await createServerSupabaseClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error) {
    console.error("Profile fetch error:", error);
    throw new Error("Failed to verify user role");
  }

  return {
    user,
    hasRole: profile?.role === requiredRole,
  };
}

/**
 * Utility to ensure user has specific role
 * @param {string} requiredRole - Required role
 * @returns {Promise<Object>} Authenticated user object
 * @throws {Error} If user doesn't have required role
 */
export async function requireServerRole(requiredRole) {
  const { user, hasRole } = await checkServerRole(requiredRole);

  if (!hasRole) {
    throw new Error(`Insufficient permissions. Required role: ${requiredRole}`);
  }

  return user;
}

/**
 * Alternative client creation for middleware (if needed)
 * Use this in middleware.js if you need to access Supabase there
 * CRITICAL: Must return both client and response updater for cookie handling
 */
export function createMiddlewareSupabaseClient(request, response) {
  if (!supabaseUrl || !supabaseAnonKey) {
    return { client: createDisabledServerClient(), response };
  }

  // Track cookies that need to be set on the response
  let cookiesToSet = [];

  const client = createSupabaseServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        // Normalize cookie retrieval across different runtime shapes:
        // - In Next.js middleware/request, request.cookies.getAll() returns [{name, value}]
        const cookies = [];

        try {
          // Preferred: RequestCookies API
          if (request.cookies && typeof request.cookies.getAll === "function") {
            const all = request.cookies.getAll();
            return all.map((c) => ({ name: c.name, value: c.value }));
          }

          // Fallback: Map-like (entries)
          if (
            request.cookies &&
            typeof request.cookies.entries === "function"
          ) {
            for (const [name, value] of request.cookies.entries()) {
              cookies.push({ name, value });
            }
            return cookies;
          }

          // Fallback: plain object
          if (request.cookies && typeof request.cookies === "object") {
            for (const [name, value] of Object.entries(request.cookies)) {
              cookies.push({ name, value });
            }
            return cookies;
          }
        } catch (e) {
          // Defensive: on any error return what we've collected so far
          if (cookies.length) return cookies;
        }

        return cookies;
      },
      setAll(newCookies) {
        // Store cookies to be set on response later
        cookiesToSet = newCookies;
      },
    },
  });

  // Apply cookies to response
  if (cookiesToSet.length > 0 && response) {
    cookiesToSet.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
  }

  return { client, response, cookiesToSet };
}

// New convenience functions for compatibility with the new version

/**
 * Create a Supabase client for Server Components and Server Actions
 * CRITICAL: This client reads auth tokens from COOKIES
 * @returns {Promise<SupabaseClient>}
 */
export async function createServerClient() {
  return createServerSupabaseClient();
}

/**
 * Get the current authenticated user from Supabase
 * This is a convenience method that creates a client and gets the user
 * @returns {Promise<Object|null>}
 */
export async function getCurrentUser() {
  const { user } = await getServerUser();
  return user;
}

/**
 * Get the current session from Supabase
 * This is a convenience method that creates a client and gets the session
 * @returns {Promise<Object|null>}
 */
export async function getCurrentSession() {
  const { session } = await getServerSession();
  return session;
}
