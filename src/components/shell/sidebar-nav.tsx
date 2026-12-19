"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardCheck, LayoutDashboard, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const MANAGER_LINKS = [
  { href: "/manager", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/manager/employees", label: "Team", icon: Users },
  { href: "/manager/reviews", label: "Reviews", icon: ClipboardCheck },
  { href: "/profile", label: "Profile", icon: UserRound },
];
const EMPLOYEE_LINKS = [
  { href: "/employee", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/employee/performance", label: "My timeline", icon: Activity },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function SidebarNav({ role }: { role: "manager" | "employee" }) {
  const pathname = usePathname();
  const links = role === "manager" ? MANAGER_LINKS : EMPLOYEE_LINKS;
  return (
    <nav className="nav" aria-label="Main navigation">
      {links.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={cn("nav-link", active && "active")} aria-current={active ? "page" : undefined}>
            <Icon size={19} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
