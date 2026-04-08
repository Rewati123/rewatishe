import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function useInfiniteProducts({
  activeVariant = "products",
  pageSize = 20,
  filters = {},
}) {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalLoaded, setTotalLoaded] = useState(0);

  const buildQuery = () => {
    let query = supabase.from("active_listings_view").select("*");

    if (activeVariant === "services") {
      query = query.eq("listing_type", "service");
    } else {
      query = query.neq("listing_type", "service");
    }

    if (filters.search && filters.search.trim()) {
      const like = `%${filters.search.trim()}%`;
      query = query.or(`title.ilike.${like},description.ilike.${like}`);
    }

    if (filters.category) {
      query = query.contains("tags", [filters.category]);
    }

    if (filters.featured) {
      query = query.eq("is_featured", true);
    }

    if (filters.priceMin) {
      query = query.gte("price", Number(filters.priceMin));
    }
    if (filters.priceMax) {
      query = query.lte("price", Number(filters.priceMax));
    }

    // Apply sorting based on filters
    const sortBy = filters.sortBy || "published_at";
    const sortOrder = filters.sortOrder === "asc";

    query = query.order(sortBy, { ascending: sortOrder });

    return query;
  };

  // Transform flat view data to nested structure for ProductCard compatibility
  const transformProduct = (item) => {
    return {
      id: item.id,
      slug: item.slug,
      shop_id: item.shop_id,
      title: item.title,
      description: item.description,
      listing_type: item.listing_type,
      price: item.price,
      created_at: item.created_at,
      published_at: item.published_at,
      is_featured: item.is_featured,
      quantity: item.quantity,
      stock: item.stock,
      sku: item.sku,
      weight: item.weight,
      dimensions: item.dimensions,
      shipping_required: item.shipping_required,
      tags: item.tags,

      // Transform flat fields to nested structure
      shops: {
        id: item.shop_id,
        shop_name: item.shop_name,
        shop_description: item.shop_description,
        logo_url: item.logo_url,
        shop_verified: item.shop_verified,
        shop_currency: item.shop_currency,
      },

      listing_images: item.primary_image_url
        ? [
            {
              image_url: item.primary_image_url,
              is_primary: true,
            },
          ]
        : [],

      // Additional fields from view
      image_count: item.image_count,
      variation_count: item.variation_count,

      // For digital products
      digital_file_type: item.digital_file_type,
      digital_file_size: item.digital_file_size,
      download_limit: item.download_limit,

      // For services
      is_online: item.is_online,
      booking_duration_minutes: item.booking_duration_minutes,
      max_attendees: item.max_attendees,
      requires_approval: item.requires_approval,
    };
  };

  const fetchMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);

    try {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error: qErr } = await buildQuery().range(from, to);

      if (qErr) throw qErr;

      const newItems = data || [];

      // Transform the flat view data to nested structure
      const transformedItems = newItems.map(transformProduct);

      setProducts((prev) => {
        const map = new Map();
        // Preserve order: existing first
        for (const p of prev) map.set(p.id, p);
        for (const p of transformedItems) map.set(p.id, p);
        return Array.from(map.values());
      });

      setTotalLoaded((prev) => prev + newItems.length);
      setHasMore(newItems.length === pageSize);
      setPage((prev) => prev + 1);
    } catch (e) {
      console.error("Error fetching products:", e);
      setError(e.message || "Failed to load");
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    setProducts([]);
    setPage(0);
    setHasMore(true);
    setError(null);
    setTotalLoaded(0);
    setInitialLoading(true);
    fetchMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVariant, JSON.stringify(filters)]);

  return {
    products,
    hasMore,
    fetchMore,
    loading,
    error,
    initialLoading,
    totalLoaded,
  };
}

export default useInfiniteProducts;
