import Link from "next/link";
import { CalendarClock, LogOut } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { currentMonth, daysLeftInMonth, monthLabel } from "@/lib/dates";
import { BrandMark } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { SidebarNav } from "@/components/shell/sidebar-nav";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const isManager = profile.role === "manager";
  const cycle = monthLabel(`${currentMonth()}-01`);
  const daysLeft = daysLeftInMonth();
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date());

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <BrandMark />
          <span className="brand-name">
            <strong>Crystal People</strong>
            <small>Monthly check-ins</small>
          </span>
        </Link>
        <div className="nav-label">{isManager ? "Manager workspace" : "My workspace"}</div>
        <SidebarNav role={profile.role} />

        {profile.site && (
          <div className="sidebar-site">
            <span>Site</span>
            <strong>{profile.site}</strong>
            <div className="zone-row" aria-label="Temperature zones at this site">
              <span className="zone frozen">−18°C</span>
              <span className="zone chilled">+4°C</span>
              <span className="zone ambient">+25°C</span>
            </div>
          </div>
        )}

        <div className="sidebar-spacer" />
        <Link href="/profile" className="sidebar-user">
          <Avatar name={profile.full_name} size="sm" />
          <span className="sidebar-user-copy">
            <strong>{profile.full_name}</strong>
            <small>{profile.job_title ?? (isManager ? "Manager" : "Team member")}</small>
          </span>
        </Link>
        <form action="/auth/signout" method="post">
          <button className="signout" type="submit">
            <LogOut size={17} aria-hidden="true" /> Sign out
          </button>
        </form>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-mobile-brand">
            <BrandMark size="sm" />
            Crystal People
          </div>
          <div className="topbar-left">
            <span className="crumb">{isManager ? "Manager workspace" : "My workspace"}</span>
          </div>
          <div className="topbar-right">
            <span className="cycle-chip" title={`${daysLeft} days left in this review cycle`}>
              <CalendarClock size={15} aria-hidden="true" />
              {cycle} cycle
              {isManager && <span className="muted">· {daysLeft}d left</span>}
            </span>
            <span className="topbar-date">{today}</span>
            <form action="/auth/signout" method="post" className="topbar-signout">
              <button className="btn btn-ghost btn-sm" type="submit" aria-label="Sign out">
                <LogOut size={16} aria-hidden="true" />
              </button>
            </form>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
