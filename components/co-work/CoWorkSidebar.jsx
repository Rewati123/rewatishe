"use client";

import { cn } from "@/lib/utils";
import {
  Home,
  Monitor,
  MessageSquare,
  MoreHorizontal,
  Settings,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const navItems = [
  { id: "home", label: "Home", icon: Home },
  { id: "meetings", label: "Meetings", icon: Monitor },
  // { id: "chat", label: "Team Chat", icon: MessageSquare },
  // { id: "more", label: "More", icon: MoreHorizontal },
];

export default function CoWorkSidebar({
  activeTab,
  onTabChange,
  meetingCount = 0,
}) {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="w-[72px] bg-white border-r border-gray-200 flex flex-col items-center py-4 gap-1">

        {/* Nav items */}
        <div className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onTabChange(item.id)}
                    className={cn(
                      "w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all",
                      isActive
                        ? "bg-blue-100 text-blue-600 ring-1 ring-blue-300"
                        : "text-gray-500 hover:text-slate-900 hover:bg-gray-100",
                    )}
                  >
                    <div className="relative">
                      <Icon className="h-5 w-5" />
                      {item.id === "meetings" && meetingCount > 0 && (
                        <span className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 rounded-full bg-blue-500 text-[9px] font-bold text-white flex items-center justify-center">
                          {meetingCount}
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-[10px] font-medium",
                        isActive ? "text-blue-400" : "",
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="bg-slate-900 text-white border-slate-700">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* Settings
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onTabChange("settings")}
              className={cn(
                "w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all",
                activeTab === "settings"
                  ? "bg-blue-100 text-blue-600"
                  : "text-gray-500 hover:text-slate-900 hover:bg-gray-100",
              )}
            >
              <Settings className="h-5 w-5" />
              <span className="text-[10px] font-medium">Settings</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-slate-900 text-white border-slate-800">
            Settings
          </TooltipContent>
        </Tooltip> */}
      </div>
    </TooltipProvider>
  );
}
