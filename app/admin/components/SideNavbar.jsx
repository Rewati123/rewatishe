'use client';
import { useState, useEffect } from "react";
import {
  ShoppingCart,
  LayoutDashboard,
  UsersRound,
  Settings,
  Store,
  Videotape,
  FileText,
  ChevronDown,
  Tags,
  MessageSquare,
  Image,
  ArrowLeftRight,
  FolderOpen,
  Plus,
  CalendarDays,
  Tag,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { useWindowWidth } from "@react-hook/window-size";
import Link from "next/link";
import { usePathname } from "next/navigation";

// ── Sub-item definitions ─────────────────────────────────────────────────────

const CMS_SUB_ITEMS = [
  { title: "All Content", href: "/admin/cms",            icon: FileText },
  { title: "New Content", href: "/admin/cms/new",        icon: Plus },
  { title: "Categories",  href: "/admin/cms/categories", icon: FolderOpen },
  { title: "Tags",        href: "/admin/cms/tags",       icon: Tags },
  { title: "Media",       href: "/admin/cms/media",      icon: Image },
  { title: "Comments",    href: "/admin/cms/comments",   icon: MessageSquare },
  { title: "Redirects",   href: "/admin/cms/redirects",  icon: ArrowLeftRight },
];

const PROGRAMS_SUB_ITEMS = [
  { title: "All Classes", href: "/admin/programs",            icon: Videotape },
  { title: "New Class",   href: "/admin/programs/new",        icon: Plus },
  { title: "Categories",  href: "/admin/programs/categories", icon: FolderOpen },
];

const SALE_EVENTS_SUB_ITEMS = [
  { title: "All Events",   href: "/admin/sales-events",        icon: CalendarDays },
  { title: "Create Event", href: "/admin/sales-events/create", icon: Plus },
];

// ── Company Pages sub-items ──────────────────────────────────────────────────
const COMPANY_PAGES_SUB_ITEMS = [
  { title: "All Companies", href: "/admin/companypages",        icon: Building2 },
  { title: "Add Company",   href: "/admin/companypages/new",    icon: Plus },
];

// ── Single nav item ──────────────────────────────────────────────────────────

function NavItem({ title, href, icon: Icon, isCollapsed, isActive }) {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={href}
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent
              ${isActive ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}
              ${isCollapsed ? "justify-center px-2" : "justify-start"}
            `}
          >
            <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? "text-primary-foreground" : ""}`} />
            {!isCollapsed && <span className="font-medium text-sm">{title}</span>}
          </Link>
        </TooltipTrigger>
        {isCollapsed && (
          <TooltipContent side="right">
            <p>{title}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}

// ── Reusable expandable nav group ────────────────────────────────────────────

function NavGroup({ label, icon: Icon, basePath, subItems, isCollapsed, pathname }) {
  const isActive = pathname.startsWith(basePath);
  const [open, setOpen] = useState(isActive);

  useEffect(() => {
    if (isActive) setOpen(true);
  }, [isActive]);

  // Collapsed: just show icon linking to base path
  if (isCollapsed) {
    return (
      <TooltipProvider delayDuration={100}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href={basePath}
              className={`
                flex items-center justify-center px-2 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent
                ${isActive ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}
              `}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-primary-foreground" : ""}`} />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>{label}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={`
          w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent
          ${isActive ? "text-primary font-semibold" : ""}
        `}
      >
        <Icon className="h-5 w-5 flex-shrink-0" />
        <span className="font-medium text-sm flex-1 text-left">{label}</span>
        <ChevronDown
          className={`h-4 w-4 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Sub-items */}
      {open && (
        <div className="ml-4 mt-0.5 border-l pl-3 space-y-0.5">
          {subItems.map((item) => {
            const itemActive =
              item.href === basePath
                ? pathname === basePath
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-2.5 px-2 py-2 rounded-md text-sm transition-all duration-150 hover:bg-accent
                  ${itemActive ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground"}
                `}
              >
                <item.icon className="h-4 w-4 flex-shrink-0" />
                {item.title}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Top-level nav items (no sub-menu) ────────────────────────────────────────

const NAV_ITEMS = [
  { title: "Categories", href: "/admin/categories", icon: LayoutDashboard },
  { title: "Product",    href: "/admin/product",    icon: ShoppingCart },
  { title: "Users",      href: "/admin/users",      icon: UsersRound },
  { title: "Shop",       href: "/admin/shops",      icon: Store },
  { title: "Settings",   href: "/admin/settings",   icon: Settings },
];

// ── Sidebar ──────────────────────────────────────────────────────────────────

export default function SideNavbar({ isCollapsed, setIsCollapsed }) {
  const pathname = usePathname();
  const onlyWidth = useWindowWidth();
  const isMobile = onlyWidth < 768;

  if (isMobile) {
    return (
      <Sheet open={!isCollapsed} onOpenChange={(open) => setIsCollapsed(!open)}>
        <SheetContent side="left" className="w-64 px-3">
          <div className="space-y-6 py-6">
            <Separator />
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.title}
                  variant={pathname.startsWith(item.href) ? "default" : "ghost"}
                  className="w-full justify-start gap-3"
                  asChild
                >
                  <Link href={item.href}>
                    <item.icon className="h-4 w-4" />
                    {item.title}
                  </Link>
                </Button>
              ))}

              {/* Company Pages Group - Mobile */}
              <NavGroup
                label="Company Pages"
                icon={Building2}
                basePath="/admin/companypages"
                subItems={COMPANY_PAGES_SUB_ITEMS}
                isCollapsed={false}
                pathname={pathname}
              />

              <NavGroup
                label="Sale Events"
                icon={Tag}
                basePath="/admin/sales-events"
                subItems={SALE_EVENTS_SUB_ITEMS}
                isCollapsed={false}
                pathname={pathname}
              />

              <NavGroup
                label="Classes"
                icon={Videotape}
                basePath="/admin/programs"
                subItems={PROGRAMS_SUB_ITEMS}
                isCollapsed={false}
                pathname={pathname}
              />

              <NavGroup
                label="CMS"
                icon={FileText}
                basePath="/admin/cms"
                subItems={CMS_SUB_ITEMS}
                isCollapsed={false}
                pathname={pathname}
              />
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      className={`
        fixed left-0 top-[56px] h-[calc(100vh-56px)] flex-shrink-0 border-r bg-background
        transition-all duration-300 ease-in-out overflow-y-auto z-40 bg-white
        ${isCollapsed ? "w-[80px]" : "w-64"}
      `}
    >
      <nav className="space-y-1 p-4 pt-2">
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.title}
            title={item.title}
            href={item.href}
            icon={item.icon}
            isCollapsed={isCollapsed}
            isActive={pathname.startsWith(item.href)}
          />
        ))}

        {/* Company Pages Group */}
        <NavGroup
          label="Company Pages"
          icon={Building2}
          basePath="/admin/companypages"
          subItems={COMPANY_PAGES_SUB_ITEMS}
          isCollapsed={isCollapsed}
          pathname={pathname}
        />

        <NavGroup
          label="Sale Events"
          icon={Tag}
          basePath="/admin/sales-events"
          subItems={SALE_EVENTS_SUB_ITEMS}
          isCollapsed={isCollapsed}
          pathname={pathname}
        />

        <NavGroup
          label="Classes"
          icon={Videotape}
          basePath="/admin/programs"
          subItems={PROGRAMS_SUB_ITEMS}
          isCollapsed={isCollapsed}
          pathname={pathname}
        />

        <NavGroup
          label="CMS"
          icon={FileText}
          basePath="/admin/cms"
          subItems={CMS_SUB_ITEMS}
          isCollapsed={isCollapsed}
          pathname={pathname}
        />
      </nav>
    </aside>
  );
}