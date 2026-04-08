import { supabase, isSupabaseConfigured } from "@/lib/supabase"

const register = async (email, password, fullName) => {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured")
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error("Registration error:", error)
    throw error
  }
}

const login = async (email, password) => {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured")
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error("Login error:", error)
    throw error
  }
}

const logout = async () => {
  if (!isSupabaseConfigured()) {
    return
  }

  try {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  } catch (error) {
    console.error("Logout error:", error)
    throw error
  }
}

const getCurrentUser = async () => {
  if (!isSupabaseConfigured()) {
    return null
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (error) throw error
    return user
  } catch (error) {
    console.error("Get current user error:", error)
    return null
  }
}

const AuthService = {
  register,
  login,
  logout,
  getCurrentUser,
}

export default AuthService
