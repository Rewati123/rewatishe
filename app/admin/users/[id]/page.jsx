"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ChevronLeft, AlertCircle } from "lucide-react";
import UserInfoCard from "../../components/profile/UserInfoCard";
import UserShopDetails from "../../components/profile/UserShopDetails";
import useProfileStore from "@/stores/profilesStore";
import useShopStore from "@/stores/shopStore";

/**
 * /admin/users/[id]/page.jsx
 *
 * Full detail page for a single user.
 * Uses Zustand stores (useProfileStore + useShopStore) directly — no API, no services.
 */


export default function UserDetailPage() {
  const { id } = useParams();
  const router = useRouter();
 
  // ── Profile store ─────────────────────────────────────────────────
  const {
    profile,
    isLoading: profileLoading,
    error: profileError,
    loadCompleteProfile,
    resetProfile,
  } = useProfileStore();
 
  // ── Shop store — pull BOTH currentShop and shopSummary ────────────
  const {
    currentShop,   // full shop row: email, phone, slug, tax_configuration etc.
    shopSummary,   // view row: total_active_listings, featured_count, avg_rating
    isLoadingShop,
    error: shopError,
    getMyShop,
    getShopWithListingsSummary,
    clearShopData,
  } = useShopStore();
 
  const isLoading = profileLoading || isLoadingShop;
  const error = profileError || shopError;
  const isVendor = profile?.role === "V";
 
  useEffect(() => {
    if (!id) return;
 
    // Reset both stores before loading a new user
    resetProfile();
    clearShopData();
 
    const load = async () => {
      // 1. Load full profile via store
      const res = await loadCompleteProfile(id);
      const role = res?.data?.profile?.role;
 
      // 2. If vendor — load full shop row + summary stats
      if (role === "V") {
        const shopRes = await getMyShop(id, true); // force fresh, not cached
        if (shopRes?.success && shopRes?.data?.id) {
          await getShopWithListingsSummary(shopRes.data.id, true);
        }
      }
    };
 
    load();
  }, [id]);
 
  // ── Loading ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="p-6 space-y-4 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }
 
  // ── Error ─────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }
 
  if (!profile) return null;
 
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.back()}
        className="gap-1.5"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Users
      </Button>
 
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">User Details</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Viewing full profile for{" "}
          <span className="font-medium">
            {profile.full_name || profile.username}
          </span>
        </p>
      </div>
 
      {/* Profile card */}
      <UserInfoCard user={profile} />
 
      {/* Shop card — only for vendors.
          Pass currentShop (full DB row) AND shopSummary (stats view) separately
          so UserShopDetails can merge and display everything. */}
      {isVendor && (
        <UserShopDetails shop={currentShop} summary={shopSummary} />
      )}
    </div>
  );
}
 