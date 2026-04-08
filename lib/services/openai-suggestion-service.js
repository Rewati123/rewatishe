import OpenAI from "openai";
import { supabase } from "@/lib/supabase";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export class OpenAISuggestionService {
  static validateAndParseResponse(content, expectedFields = []) {
    const tryParse = (text) => {
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    };

    // 1) Direct parse
    let parsed = tryParse(content);

    // 2) If failed, try to extract first JSON array substring
    if (!parsed) {
      const start = content.indexOf("[");
      const end = content.lastIndexOf("]");
      if (start !== -1 && end !== -1 && end > start) {
        const slice = content.slice(start, end + 1);
        parsed = tryParse(slice);
      }
    }

    // 3) If still not parsed, regex fallback: extract shop_name fields
    if (!parsed) {
      const names = [];
      const re = /"shop_name"\s*:\s*"([^"]+)"/g;
      let m;
      while ((m = re.exec(content)) !== null) {
        if (m[1]) names.push({ shop_name: m[1] });
      }
      if (names.length) return names;

      console.warn(
        "Unexpected OpenAI response format:",
        content.substring(0, 200)
      );
      return [];
    }

    // Normalize to array
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.suggestions)) return parsed.suggestions;
    if (parsed && Array.isArray(parsed.shops)) return parsed.shops;
    if (typeof parsed === "object" && parsed !== null) return [parsed];

    return [];
  }

  static async getProductSuggestions(userProfile, context = {}) {
    try {
      // Fetch real products from database
      const { data: products } = await supabase
        .from("listings")
        .select(
          `
          id,
          title,
          description,
          price,
          average_rating,
          total_reviews,
          category,
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .order("average_rating", { ascending: false })
        .limit(20);

      if (!products || products.length === 0) {
        return [];
      }

      // Use AI to rank products based on user profile and context
      const productSummary = products
        .map(
          (p) =>
            `${p.title} (${p.category}, ₹${p.price}, Rating: ${p.average_rating}/5)`
        )
        .join("\n");

      const rankingPrompt = `Based on this user profile: ${JSON.stringify(
        userProfile
      )} and context: ${JSON.stringify(
        context
      )}, rank these products by relevance (most relevant first). Return ONLY a JSON array of product titles in ranked order.

Available products:
${productSummary}

Return ONLY: ["Title 1", "Title 2", ...]`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: rankingPrompt }],
        temperature: 0.6,
        max_tokens: 300,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return products.slice(0, 5).map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          category: p.category,
          price: p.price,
        }));
      }

      // Parse ranked titles
      const rankedTitles = this.validateAndParseResponse(content, []);

      // Map back to actual products
      const rankedProducts = rankedTitles
        .map((title) => products.find((p) => p.title === title))
        .filter(Boolean)
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          category: p.category,
          price: p.price,
          rating: p.average_rating,
          reviews: p.total_reviews,
          image: p.listing_images?.[0]?.image_url,
        }));

      return rankedProducts.length > 0
        ? rankedProducts
        : products.slice(0, 5).map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description,
            category: p.category,
            price: p.price,
          }));
    } catch (error) {
      console.error("Error in getProductSuggestions:", {
        message: error.message,
        userProfile: userProfile?.id || "unknown",
        context,
      });
      return [];
    }
  }

  static async getShopSuggestions(userLocation, preferences = {}) {
    try {
      const prompt = `Suggest 5 women-owned shop name ideas based on location: ${JSON.stringify(
        userLocation
      )} and preferences: ${JSON.stringify(
        preferences
      )}. Return a STRICT JSON array (no keys, no prose) of objects with fields: shop_name, category, description, why_recommended.`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.6,
        max_tokens: 400,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Empty response from OpenAI");
      }

      return this.validateAndParseResponse(content, [
        "shop_name",
        "category",
        "description",
      ]);
    } catch (error) {
      console.error("Error in getShopSuggestions:", {
        message: error.message,
        userLocation,
        preferences,
      });
      return [];
    }
  }

  static async getCommunityPostSuggestions(
    userProfile,
    recentActivity = [],
    context = {}
  ) {
    try {
      const {
        draft = "",
        mode = "post",
        postType = "post",
        hasMedia = false,
        hashtags = [],
        linkPreview = null,
        replyingTo = null,
      } = context || {};

      const system = `You generate short, context-relevant suggestions for a social app.
Rules:
- STRICTLY base suggestions on the user's typed text ("draft").
- Do NOT introduce unrelated topics. If the draft mentions birthdays, talk about birthdays; if it mentions jobs, talk about jobs, etc.
- For mode=comment or reply: return concise, friendly replies (max 160 characters). No hashtags. No salesy tone.
- For mode=post: return engaging post ideas grounded in the draft; may include up to 3 relevant hashtags actually related to the draft words.
- If the draft is empty, use user profile and recentActivity to suggest general, professional, neutral community content (no gender-focus unless present in profile or draft).
- Output ONLY a JSON array of objects with fields: { "content": string, "hashtags"?: string[] }.`;

      const userMsg = {
        role: "user",
        content: `Profile: ${JSON.stringify(
          userProfile
        )}\nRecentActivity: ${JSON.stringify(
          recentActivity
        )}\nContext: ${JSON.stringify({
          draft,
          mode,
          postType,
          hasMedia,
          hashtags,
          linkPreview,
          replyingTo,
        })}\nTask: Suggest 3 options following the Rules.`,
      };

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "system", content: system }, userMsg],
        temperature: 0.6,
        max_tokens: 400,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Empty response from OpenAI");
      }

      return this.validateAndParseResponse(content, ["content"]);
    } catch (error) {
      console.error("Error in getCommunityPostSuggestions:", {
        message: error.message,
        userProfile: userProfile?.id || "unknown",
        context,
      });
      return [];
    }
  }

  static async getSearchSuggestions(query, category = null) {
    try {
      const prompt = `For search query "${query}" ${
        category ? `in category ${category}` : ""
      }, suggest 5 related search terms for a women's e-commerce platform. Return JSON array of strings.`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        max_tokens: 150,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Empty response from OpenAI");
      }

      return this.validateAndParseResponse(content);
    } catch (error) {
      console.error("Error in getSearchSuggestions:", {
        message: error.message,
        query,
        category,
      });
      return [];
    }
  }

  static async getBusinessAdvice(businessType, challenge) {
    try {
      const prompt = `Provide 3 actionable business advice points for a ${businessType} business facing: ${challenge}. Focus on women entrepreneurs. Return JSON with advice, reasoning, action_steps.`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.6,
        max_tokens: 400,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Empty response from OpenAI");
      }

      return this.validateAndParseResponse(content, ["advice", "reasoning"]);
    } catch (error) {
      console.error("Error in getBusinessAdvice:", {
        message: error.message,
        businessType,
        challenge,
      });
      return [];
    }
  }

  static async getProfileEnhancements(profile, context = {}) {
    try {
      const system = `You are an expert career coach helping users improve their profiles.
Rules:
- Output STRICT JSON object only. No prose.
- Fields: {"headline": string, "bio": string, "skills": string[]}
- Keep headline <= 120 chars, professional and specific.
- Bio <= 400 chars, concise, first-person.
- Skills: up to 6 concise skill names.
- Tailor to user's industry, role, experience, interests if provided.`;

      const userMsg = {
        role: "user",
        content: `CurrentProfile: ${JSON.stringify(
          profile
        )}\nContext: ${JSON.stringify(
          context
        )}\nTask: Suggest an improved headline, bio, and a short skills list.`,
      };

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "system", content: system }, userMsg],
        temperature: 0.6,
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from OpenAI");

      // For this method we expect a single object
      const parsed = (() => {
        try {
          return JSON.parse(content);
        } catch {
          return null;
        }
      })();
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const { headline = "", bio = "", skills = [] } = parsed;
        return { headline, bio, skills: Array.isArray(skills) ? skills : [] };
      }

      // Fallback minimal object
      return {
        headline: profile?.headline || "",
        bio: profile?.bio || "",
        skills: [],
      };
    } catch (error) {
      console.error("Error in getProfileEnhancements:", {
        message: error.message,
        userId: profile?.id || "unknown",
        context,
      });
      return {
        headline: profile?.headline || "",
        bio: profile?.bio || "",
        skills: [],
      };
    }
  }
}
