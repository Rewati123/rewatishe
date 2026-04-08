export class BasicAISupportFallback {
  /**
   * Provides basic fallback responses when AI services are unavailable
   */
  static getBasicResponse(query, userType) {
    const normalizedQuery = query.toLowerCase();
    const category = this.categorizeQuery(normalizedQuery, userType);

    return {
      response: this.getResponseForCategory(category, userType),
      category: {
        category: category,
        priority: this.getPriorityForCategory(category),
        needsHuman: this.needsHumanForCategory(category),
      },
      suggestions: this.getSuggestionsForCategory(category, userType),
      businessAdvice: this.getBusinessAdviceForCategory(category, userType),
    };
  }

  /**
   * Basic categorization based on keywords
   */
  static categorizeQuery(query, userType) {
    // Technical issues
    if (
      query.includes("error") ||
      query.includes("bug") ||
      query.includes("broken") ||
      query.includes("not working") ||
      query.includes("crash") ||
      query.includes("loading")
    ) {
      return "technical";
    }

    // Account/profile related
    if (
      query.includes("account") ||
      query.includes("profile") ||
      query.includes("login") ||
      query.includes("password") ||
      query.includes("verification")
    ) {
      return "account";
    }

    // Payment/billing
    if (
      query.includes("payment") ||
      query.includes("billing") ||
      query.includes("subscription") ||
      query.includes("refund") ||
      query.includes("money")
    ) {
      return "billing";
    }

    // Shop/business related
    if (
      query.includes("shop") ||
      query.includes("business") ||
      query.includes("sell") ||
      query.includes("product") ||
      query.includes("listing")
    ) {
      return "business";
    }

    // Community/social features
    if (
      query.includes("follow") ||
      query.includes("connect") ||
      query.includes("message") ||
      query.includes("network") ||
      query.includes("community")
    ) {
      return "community";
    }

    // Default to general help
    return "general";
  }

  /**
   * Get response text for each category
   */
  static getResponseForCategory(category, userType) {
    const responses = {
      technical:
        "I understand you're experiencing a technical issue. Here are some quick troubleshooting steps:\n\n1. Try refreshing your browser\n2. Clear your browser cache\n3. Check your internet connection\n4. Try using a different browser\n\nIf the issue persists, please contact our support team with details about what you were doing when the error occurred.",

      account:
        "For account-related issues, here's what you can try:\n\n1. Check your email for verification messages\n2. Try resetting your password using the 'Forgot Password' link\n3. Ensure you're using the correct email address\n4. Check your spam folder for important emails\n\nIf you're still having trouble, our support team can help you directly.",

      billing:
        "For billing and payment questions:\n\n1. Check your account settings for billing information\n2. Verify your payment method is valid and up to date\n3. Review your subscription status\n4. Contact your bank if payments are being declined\n\nFor refunds or billing disputes, please contact our support team directly.",

      business:
        userType === "vendor"
          ? "As a vendor, here are some resources to help you:\n\n1. Visit our vendor dashboard for shop management tools\n2. Check the vendor guidelines for best practices\n3. Use our analytics to track your performance\n4. Join our vendor community for tips and support\n\nFor specific business questions, our vendor support team is here to help."
          : "For business and shopping questions:\n\n1. Browse our shop directory to find what you need\n2. Use filters to narrow down your search\n3. Check product reviews and ratings\n4. Contact sellers directly through our messaging system\n\nOur customer support team can also assist with shopping questions.",

      community:
        "For community and networking features:\n\n1. Update your profile to attract more connections\n2. Join relevant groups and discussions\n3. Engage with posts through likes and comments\n4. Use our messaging system to connect with others\n\nOur community guidelines can help you make the most of these features.",

      general:
        "Welcome to SheConomy! I'm here to help you navigate our platform.\n\nCommon resources:\n• Getting Started Guide\n• FAQs section\n• Video tutorials\n• Community guidelines\n\nFor specific questions, feel free to contact our support team. We're here to help you succeed!",
    };

    return responses[category] || responses.general;
  }

  /**
   * Get priority level for each category
   */
  static getPriorityForCategory(category) {
    const priorities = {
      technical: "high",
      billing: "high",
      account: "medium",
      business: "medium",
      community: "low",
      general: "low",
    };
    return priorities[category] || "low";
  }

  /**
   * Determine if human support is needed
   */
  static needsHumanForCategory(category) {
    const needsHuman = {
      technical: true,
      billing: true,
      account: false,
      business: false,
      community: false,
      general: false,
    };
    return needsHuman[category] || false;
  }

  /**
   * Get helpful suggestions for each category
   */
  static getSuggestionsForCategory(category, userType) {
    const suggestions = {
      technical: [
        "Check our status page for known issues",
        "Try using the mobile app if the website isn't working",
        "Update your browser to the latest version",
        "Disable browser extensions that might interfere",
      ],

      account: [
        "Complete your profile to unlock all features",
        "Enable two-factor authentication for security",
        "Update your notification preferences",
        "Connect your social media accounts",
      ],

      billing: [
        "Set up automatic payments to avoid interruptions",
        "Review available subscription plans",
        "Check for available promotions or discounts",
        "Download invoices from your account settings",
      ],

      business:
        userType === "vendor"
          ? [
              "Optimize your shop description with keywords",
              "Upload high-quality product photos",
              "Respond promptly to customer messages",
              "Use our promotional tools to boost visibility",
            ]
          : [
              "Save items to your wishlist for later",
              "Follow your favorite shops for updates",
              "Join groups related to your interests",
              "Rate and review purchases to help others",
            ],

      community: [
        "Join groups that match your interests",
        "Participate in discussions and events",
        "Share your expertise through posts",
        "Connect with like-minded entrepreneurs",
      ],

      general: [
        "Explore our featured shops and products",
        "Join our newsletter for updates and tips",
        "Follow us on social media",
        "Check out our blog for success stories",
      ],
    };

    return suggestions[category] || suggestions.general;
  }

  /**
   * Get business advice for vendors
   */
  static getBusinessAdviceForCategory(category, userType) {
    if (userType !== "vendor") return null;

    const businessAdvice = {
      business: [
        "Focus on building authentic relationships with customers",
        "Use high-quality photos and detailed descriptions",
        "Respond to customer inquiries within 24 hours",
        "Consider offering promotions for first-time buyers",
      ],

      community: [
        "Engage authentically in community discussions",
        "Share your expertise without being overly promotional",
        "Build relationships before trying to sell",
        "Participate in relevant groups and forums",
      ],

      general: [
        "Define your unique value proposition clearly",
        "Build a consistent brand across all touchpoints",
        "Focus on customer satisfaction over quick sales",
        "Use analytics to understand your audience better",
      ],
    };

    return businessAdvice[category] || businessAdvice.general;
  }
}
