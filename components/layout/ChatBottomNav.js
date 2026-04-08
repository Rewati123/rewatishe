"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone, Users, Archive, Settings } from "lucide-react";
import { useUnreadCounts } from "@/stores/realtime-store-provider";

const navItems = [
  { href: "/chat", icon: MessageCircle, label: "Chats", countKey: "messages" },
  { href: "/chat/calls", icon: Phone, label: "Calls", countKey: "calls" },
  { href: "/chat/groups", icon: Users, label: "Groups", countKey: "groups" },
  { href: "/chat/archived", icon: Archive, label: "Archived" },
  { href: "/chat/settings", icon: Settings, label: "Settings" },
];

const ChatBottomNav = () => {
  const pathname = usePathname();
  const unreadCounts = useUnreadCounts();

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
              className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors relative ${
                isActive ? "text-brand bg-brand/10" : "text-muted-foreground"
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {item.countKey && unreadCounts[item.countKey] > 0 && (
                  <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadCounts[item.countKey] > 99 ? "99+" : unreadCounts[item.countKey]}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default ChatBottomNav;
