"use client"

import Link from "next/link"
import {
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"

import {
  ShoppingBag,
  Users,
  UserPlus,
  LineChart,
  Briefcase,
  DollarSign,
  ShoppingCart,
  BarChart,
  BookOpen,
  TrendingUp,
  Award,
  Settings,
  Globe,
} from "lucide-react"

export default function BusinessDropdown() {
  const myAppsItems = [
    { icon: ShoppingBag, title: "Sell", path: "/business/sell" },
    { icon: Users, title: "Groups", path: "/business/groups" },
    { icon: UserPlus, title: "Talent", path: "/business/talent" },
    { icon: LineChart, title: "Talent Insights", path: "/business/talent-insights" },
    { icon: Briefcase, title: "Post a job", path: "/business/post-a-job" },
    { icon: DollarSign, title: "Sales", path: "/business/sales" },
    { icon: ShoppingCart, title: "Services Marketplace", path: "/business/services-marketplace" },
    { icon: BarChart, title: "Marketing", path: "/business/marketing" },
    { icon: TrendingUp, title: "Advertise", path: "/business/advertise" },
    { icon: BookOpen, title: "Learning", path: "/business/learning" },
    { icon: Award, title: "Awards", path: "/business/awards" },
  ]

  const exploreMoreItems = [
    {
      icon: UserPlus,
      title: "Hire on LinkedIn",
      description: "Find, attract and recruit talent",
      path: "/explore/hire-on-linkedin",
    },
    {
      icon: DollarSign,
      title: "Sell with LinkedIn",
      description: "Unlock sales opportunities",
      path: "/explore/sell-with-linkedin",
    },
    {
      icon: Briefcase,
      title: "Post a job for $0",
      description: "Get qualified applicants fast",
      path: "/explore/post-a-job",
    },
    {
      icon: BarChart,
      title: "Advertise on LinkedIn",
      description: "Acquire customers and grow your business",
      path: "/explore/advertise-on-linkedin",
    },
    {
      icon: ShoppingBag,
      title: "Elevate your small business",
      description: "Find new clients and build credibility",
      path: "/explore/small-business",
    },
    {
      icon: BookOpen,
      title: "Learn with LinkedIn",
      description: "Courses to develop your employees",
      path: "/explore/learn",
    },
    {
      icon: Settings,
      title: "Admin Center",
      description: "Manage billing and account details",
      path: "/explore/admin-center",
    },
    {
      icon: Globe,
      title: "Create a Company Page",
      description: "Build your brand presence",
      path: "/company/setup/new",
    },
  ]

  return (
    <DropdownMenuContent align="end" className="w-[700px] p-0 max-h-[80vh]">
      <div className="flex">
        {/* Left Column: My Apps */}
        <div className="w-1/2 max-h-[80vh] overflow-auto p-4 pr-2 border-r">
          <h3 className="font-semibold text-lg text-gray-900">My Apps</h3>
          <div className="mt-3 space-y-1">
            {myAppsItems.map((item, idx) => {
              const Icon = item.icon
              return (
                <Link key={idx} href={item.path}>
                  <DropdownMenuItem className="flex items-center gap-3 px-2 py-2 text-sm text-gray-800 hover:bg-gray-100">
                    <Icon className="h-5 w-5 text-gray-600" />
                    {item.title}
                  </DropdownMenuItem>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Right Column: Explore More */}
        <div className="w-1/2 max-h-[80vh] overflow-auto p-4 pl-2">
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
            Explore more for business
          </h3>
          <div className="space-y-2">
            {exploreMoreItems.map((item, idx) => {
              const Icon = item.icon
              return (
                <Link key={idx} href={item.path}>
                  <DropdownMenuItem className="flex gap-3 px-2 py-3 hover:bg-gray-100">
                    <Icon className="h-5 w-5 text-gray-600 mt-1 flex-shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-medium text-sm text-gray-800">{item.title}</span>
                      <span className="text-xs text-gray-500">{item.description}</span>
                    </div>
                  </DropdownMenuItem>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </DropdownMenuContent>
  )
}
