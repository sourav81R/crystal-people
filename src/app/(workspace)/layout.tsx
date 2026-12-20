import Link from "next/link";
import { CalendarClock, LogOut } from "lucide-react";
import { getClaims, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, daysLeftInMonth, monthLabel } from "@/lib/dates";
import { BrandMark } from "@/components/brand/logo";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { UserMenu } from "@/components/shell/user-menu";
import { Copyright } from "@/components/shell/copyright";
import { NavDrawer, NavDrawerProvider, NavDrawerToggle } from "@/components/shell/nav-drawer";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const [profile, claims] = await Promise.all([requireProfile(), getClaims()]);
  const avatarUrl = await signedAvatarUrl(profile.avatar_path);
  const isManager = profile.role === "manager";
  const cycle = monthLabel(`${currentMonth()}-01`);
  const daysLeft = daysLeftInMonth();
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date());

  return (
    <NavDrawerProvider>
    <div className="shell">
      <NavDrawer label={isManager ? "Manager workspace" : "My workspace"}>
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
            <span className="zone-title">Storage zones · target temperature</span>
            <ul className="zone-row">
              <li className="zone frozen" title="Frozen zone, kept at −18°C (target, not a live reading)"><span>Frozen</span><b>−18°C</b></li>
              <li className="zone chilled" title="Chilled zone, kept at +4°C (target, not a live reading)"><span>Chilled</span><b>+4°C</b></li>
              <li className="zone ambient" title="Ambient zone, kept at +25°C (target, not a live reading)"><span>Ambient</span><b>+25°C</b></li>
            </ul>
          </div>
        )}

        <div className="sidebar-spacer" />
        <form action="/auth/signout" method="post">
          <button className="sidebar-signout" type="submit">
            <LogOut size={18} aria-hidden="true" /> Sign out
          </button>
        </form>
      </NavDrawer>

      <div className="main">
        <header className="topbar">
          <NavDrawerToggle />
          <div className="topbar-mobile-brand">
            <BrandMark size="sm" />
            <span className="brand-text">Crystal People</span>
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
            <UserMenu
              name={profile.full_name}
              email={typeof claims?.email === "string" ? claims.email : undefined}
              roleLabel={profile.job_title ?? (isManager ? "Manager" : "Team member")}
              avatarUrl={avatarUrl}
              homeHref={isManager ? "/manager" : "/employee"}
            />
          </div>
        </header>
        <main className="page">{children}</main>
        <Copyright className="app-copyright" />
      </div>
    </div>
    </NavDrawerProvider>
  );
}

/** A short-lived link to the person's photo, or null (initials are shown instead). */
async function signedAvatarUrl(path: string | null | undefined) {
  if (!path) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}
