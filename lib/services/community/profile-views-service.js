// /lib/services/community/profile-views-service.js
import { supabase } from "@/lib/supabase"

class ProfileViewsService {
  constructor() {
    this.supabase = supabase
  }

  // Insert new view when someone views a profile
  async insertView({ viewer_id, viewed_id }) {
    if (!viewer_id || !viewed_id || viewer_id === viewed_id) return

    const { error } = await this.supabase.from("profile_views").insert([
      { viewer_id, viewed_id },
    ])

    if (error) {
      console.error("Error inserting profile view:", error)
    }
  }

  // Fetch list of viewers for a profile
  async getViewers(viewed_id) {
    const { data, error } = await this.supabase
      .from("profile_views")
      .select(`
        viewed_at,
        viewer:profiles!profile_views_viewer_id_fkey (
          id, full_name, avatar_url, occupation, gender, is_verified
        )
      `)
      .eq("viewed_id", viewed_id)
      .filter("viewer.gender", "eq", true)
      .filter("viewer.is_verified", "eq", true)
      .order("viewed_at", { ascending: false })

    if (error) {
      console.error("Error fetching profile views:", error)
      return []
    }

    return data
  }
}

// Singleton instance export
export const profileViewsService = new ProfileViewsService()
