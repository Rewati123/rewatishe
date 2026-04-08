"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Plus, Bell, User } from "lucide-react";

const navItems = [
  { href: "/community", icon: Home, label: "Home" },
  { href: "/community/network", icon: Users, label: "My Network" },
  { href: "/community/create", icon: Plus, label: "Post" },
  { href: "/community/notifications", icon: Bell, label: "Notifications" },
  { href: "/profile", icon: User, label: "Me" },
];

const CommunityBottomNav = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t xl:hidden">
      <div className="flex items-center justify-around py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors ${
                isActive ? "text-primary bg-primary/10" : "text-muted-foreground"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default CommunityBottomNav;
