"use client";

import Link from "next/link";
import {
  Home,
  Users,
  PlusSquare,
  Briefcase,
  Bell
} from "lucide-react";

export default function SHEconomyBottomNavbar() {
  return (
    // <nav className="fixed bottom-0 left-0 right-0 z-50 shadow md:hidden">
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-300 shadow md:hidden">
      <div className="flex justify-around items-center py-2">
        <Link href="/home" className="flex flex-col items-center text-sm text-gray-700 hover:text-brand transition-colors">
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link href="/network" className="flex flex-col items-center text-sm text-gray-700 hover:text-brand transition-colors">
          <Users className="w-5 h-5" />
          <span>Network</span>
        </Link>
        <Link href="/post" className="flex flex-col items-center text-sm text-gray-700 hover:text-brand transition-colors">
          <PlusSquare className="w-5 h-5" />
          <span>Post</span>
        </Link>
        <Link href="/jobs" className="flex flex-col items-center text-sm text-gray-700 hover:text-brand transition-colors">
          <Briefcase className="w-5 h-5" />
          <span>Jobs</span>
        </Link>
        <Link href="/notifications" className="flex flex-col items-center text-sm text-gray-700 hover:text-brand transition-colors">
          <Bell className="w-5 h-5" />
          <span>Notifications</span>
        </Link>
      </div>
    </nav>
  );
}
