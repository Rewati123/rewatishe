"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
  TrendingUp,
  Zap,
  Tag,
  Award,
  Users,
  Heart,
  Eye,
  Store,
} from "lucide-react";
import ProductSection from "./ProductSection";
import CategorySection from "./CategorySection";
import SectionHeader from "./SectionHeader";
import ShopGrid from "./ShopGrid";

export default function ProductSections() {
  const [bestSellers, setBestSellers] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [deals, setDeals] = useState([]);
  const [services, setServices] = useState([]);
  const [shops, setShops] = useState([]);
  const [categoryProducts, setCategoryProducts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllSections();
  }, []);

  const fetchAllSections = async () => {
    try {
      // Featured Products (if no featured, get random products)
      let { data: featuredData } = await supabase
        .from("listings")
        .select(
          `
          id, title, price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .eq("is_featured", true)
        .not("price", "is", null)
        .gt("price", 0)
        .order("created_at", { ascending: false })
        .limit(8);

      if (!featuredData || featuredData.length === 0) {
        const { data: randomData } = await supabase
          .from("listings")
          .select(
            `
            id, title, price, slug, listing_type,
            shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
            listing_images(image_url, is_primary)
          `
          )
          .eq("is_active", true)
          .eq("listing_status", "active")
          .not("price", "is", null)
          .gt("price", 0)
          .order("title", { ascending: true });
        featuredData = randomData;
      }

      // Popular Services
      const { data: servicesData } = await supabase
        .from("listings")
        .select(
          `
          id, title, price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .eq("listing_type", "service")
        .not("price", "is", null)
        .gt("price", 0)
        .order("created_at", { ascending: false });

      // Today's Deals
      const { data: dealsData } = await supabase
        .from("listings")
        .select(
          `
          id, title, price, sale_price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .not("sale_price", "is", null)
        .gt("sale_price", 0)
        .order("created_at", { ascending: false });

      // Trending Now (recent with different offset)
      const { data: trendingData } = await supabase
        .from("listings")
        .select(
          `
          id, title, price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .not("price", "is", null)
        .gt("price", 0)
        .order("updated_at", { ascending: false })
        .range(8, 15);

      // Best Sellers (random selection)
      const { data: bestSellersData } = await supabase
        .from("listings")
        .select(
          `
          id, title, price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .neq("listing_type", "service")
        .not("price", "is", null)
        .gt("price", 0)
        .order("id", { ascending: false });

      // Popular Shops
      const { data: shopsData } = await supabase
        .from("shops")
        .select(
          `
          id, shop_name, shop_description, shop_currency, verified, average_rating, total_reviews, logo_url
        `
        )
        .eq("is_active", true)
        .order("total_reviews", { ascending: false })
        .limit(6);

      // Category-wise products
      const { data: categories } = await supabase
        .from("categories")
        .select("category_id, category")
        .eq("status", "A")
        .eq("level", 0)
        .order("position");

      const categoryProductsData = {};
      if (categories) {
        const filtered = categories.filter((c) => {
          const n = (c.category || "").trim().toLowerCase();
          return (
            n &&
            n !== "products without category" &&
            n !== "product without category" &&
            n !== "uncategorized" &&
            n !== "without category"
          );
        });
        for (const category of filtered) {
          const { data: products } = await supabase
            .from("listings")
            .select(
              `
              id, title, price, slug, listing_type,
              shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
              listing_images(image_url, is_primary)
            `
            )
            .eq("category", category.category_id)
            .eq("is_active", true)
            .eq("listing_status", "active")
            .not("price", "is", null)
            .gt("price", 0)
            .not("listing_images.image_url", "is", null);

          // Filter products with images and prices
          const validProducts =
            products?.filter(
              (product) =>
                product.price &&
                product.price > 0 &&
                product.listing_images &&
                product.listing_images.length > 0 &&
                product.listing_images.some((img) => img.image_url)
            ) || [];

          categoryProductsData[category.category] = {
            products: validProducts,
            categoryId: category.category_id,
          };
        }
      }

      setBestSellers(bestSellersData || []);
      setFeatured(featuredData || []);
      setTrending(trendingData || []);
      setDeals(dealsData || []);
      setServices(servicesData || []);
      setShops(shopsData || []);
      setCategoryProducts(categoryProductsData);
    } catch (error) {
      console.error("Error fetching sections:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 p-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-4">
            <div className="h-6 bg-gray-200 rounded w-48 animate-pulse"></div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, j) => (
                <div
                  key={j}
                  className="bg-gray-200 rounded-lg h-64 animate-pulse"
                ></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-12 p-4">
      <ProductSection
        icon={Zap}
        title="Best Sellers"
        iconColor="text-blue-600"
        products={bestSellers}
        viewAllLink="/commerce?filter=bestsellers"
      />

      <ProductSection
        icon={Award}
        title="Featured Products"
        iconColor="text-yellow-600"
        products={featured}
        viewAllLink="/commerce?filter=featured"
      />

      <ProductSection
        icon={Users}
        title="Popular Services"
        iconColor="text-green-600"
        products={services}
        viewAllLink="/commerce?type=service"
      />

      <ProductSection
        icon={Tag}
        title="Today's Deals"
        iconColor="text-red-600"
        products={deals}
        showDiscount={true}
        viewAllLink="/commerce?filter=deals"
      />

      <ProductSection
        icon={TrendingUp}
        title="Trending Now"
        iconColor="text-orange-600"
        products={trending}
        viewAllLink="/commerce?filter=trending"
      />

      {shops.length > 0 && (
        <section>
          <SectionHeader
            icon={Store}
            title="Popular Shops"
            iconColor="text-purple-600"
            viewAllLink="/shops"
          />
          <ShopGrid shops={shops} />
        </section>
      )}

      {Object.entries(categoryProducts)
        .filter(
          ([categoryName, categoryData]) =>
            categoryData.products && categoryData.products.length > 0
        )
        .map(([categoryName, categoryData]) => (
          <CategorySection
            key={categoryName}
            categoryName={categoryName}
            products={categoryData.products}
          />
        ))}
    </div>
  );
}
