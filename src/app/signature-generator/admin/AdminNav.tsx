"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLinkIcon, HistoryIcon, LayoutDashboardIcon, PaletteIcon, UsersIcon,
} from "lucide-react";
import { cn } from "@/utilities/ui";

const NAV = [
  { href: "/signature-generator/admin", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/signature-generator/admin/users", label: "Users", icon: UsersIcon },
  { href: "/signature-generator/admin/brands", label: "Brands", icon: PaletteIcon }, // look, email domain and webinar banner per brand
  { href: "/signature-generator/admin/log", label: "Activity log", icon: HistoryIcon },
];

const item = "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4 [&_svg]:shrink-0";
const idle = "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground";

/** The admin menu. Highlights the section you're in. */
export default function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/signature-generator/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
          className={cn(item, isActive(href) ? "bg-sidebar-accent text-sidebar-primary" : idle)}>
          <Icon />
          {label}
        </Link>
      ))}
      <Link href="/signature-generator" className={cn(item, idle, "lg:mt-2")}>
        <ExternalLinkIcon />
        My signature
      </Link>
    </nav>
  );
}
