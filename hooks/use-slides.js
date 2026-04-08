"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

// Mock slides for testing
const mockSlides = [
  {
    id: 1,
    title: "",
    description: "",
    image:
      "https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-banner/sheconomy-banner.png?w=1200&h=600&fit=crop",
    cta: "/curate-shop",

    sort_order: 1,
    is_active: true,
  },
  {
    id: 2,
    title: "Shop from Women-Owned Businesses",
    description:
      "Discover amazing products and services from female entrepreneurs",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&h=600&fit=crop",
    cta: "Shop Now",
    ctaLink: "/commerce",
    sort_order: 2,
    is_active: true,
  },
  {
    id: 3,
    title: "Connect & Network",
    description:
      "Build meaningful connections with like-minded women in business",
    image:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&h=600&fit=crop",
    cta: "Join Community",
    ctaLink: "/community",
    sort_order: 3,
    is_active: true,
  },
];

export function useSlides(type) {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSlides();
  }, [type]);

  const fetchSlides = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from("slides")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (type) {
        query = query.eq("type", type);
      }

      const { data, error: slideError } = await query;

      if (slideError) {
        // Handle API key errors gracefully
        if (slideError.message?.includes("No API key found")) {
          console.warn("Slides API unavailable, using mock data");
          setSlides(mockSlides);
          return;
        }
        // Handle missing table gracefully
        if (
          slideError.code === "42P01" ||
          (slideError.message?.includes("relation") &&
            slideError.message?.includes("does not exist"))
        ) {
          console.warn("Slides table does not exist, using mock data");
          setSlides(mockSlides);
          return;
        }
        throw slideError;
      }

      // If no data from database, use mock slides
      setSlides(data && data.length > 0 ? data : mockSlides);
    } catch (err) {
      // On error, use mock slides as fallback
      if (err.message?.includes("No API key found")) {
        console.warn("Slides service unavailable, using mock data");
      }
      setSlides(mockSlides);
    } finally {
      setLoading(false);
      setError(null); // Clear any previous errors since we have fallback
    }
  };

  return { slides, loading, error, refetch: fetchSlides };
}
