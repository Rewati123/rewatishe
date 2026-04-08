"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import profileService from "@/lib/services/shared/profile-service";
import { cn } from "@/lib/utils";
import { ShoppingBag, Users, Store, MessageCircle, Shapes } from "lucide-react";

const baseTabs = [
  { name: "Commerce", href: "/commerce", icon: ShoppingBag },
  { name: "Community", href: "/community", icon: Users },
  { name: "Curate Shop", href: "/curate-shop", icon: Store },
  { name: "Chat", href: "/chat", icon: MessageCircle },
  { name: "Classes", href: "/classes", icon: Shapes },
];

const NavigationTabs = () => {
  const pathname = usePathname();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        profileService.getProfile(user.id).then(({ data }) => {
          if (data) setProfile(data);
        });
      }
    });
  }, []);

  const tabs = baseTabs.map((t) => {
    if (t.name === "Curate Shop") {
      if (!profile) return { ...t, href: "/curate-shop" };
      if (profile?.role === "vendor")
        return { ...t, href: "/vendor/dashboard" };
      return { ...t, href: "/curate-shop" };
    }
    return t;
  });

  return (
    <nav className="flex items-center space-x-1 bg-muted/50 rounded-lg p-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">
              {tab.name === "Curate Shop" && profile?.role === "vendor"
                ? "Manage Shop"
                : tab.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};

export default NavigationTabs;
