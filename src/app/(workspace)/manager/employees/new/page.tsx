import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { loadTeam } from "@/lib/team";
import { adminConfigured } from "@/lib/supabase/admin";
import { InviteForm } from "./invite-form";

const DEFAULT_DEPARTMENTS = ["Warehouse Operations", "Inventory Control", "Dispatch & Loading", "Quality & Food Safety", "Refrigeration & Maintenance"];

export default async function AddTeamMemberPage() {
  const [manager, { members }] = await Promise.all([requireProfile("manager"), loadTeam()]);
  const unique = (values: Array<string | null | undefined>) => [...new Set(values.filter((v): v is string => !!v))].sort();

  return (
    <>
      <Link className="btn btn-primary back-link" href="/manager/employees"><ArrowLeft size={17} aria-hidden="true" /> Back to Team</Link>
      <header className="page-header">
        <div>
          <p className="eyebrow">Manager workspace</p>
          <h1>Add a team member</h1>
          <p className="lede">Create their account and share a one-time set-up link, by WhatsApp or however your team talks. They choose their own password.</p>
        </div>
      </header>
      <InviteForm
        enabled={adminConfigured()}
        managerName={manager.full_name}
        defaultSite={manager.site ?? ""}
        sites={unique([manager.site, ...members.map((m) => m.site)])}
        departments={unique([...DEFAULT_DEPARTMENTS, ...members.map((m) => m.department)])}
        jobTitles={unique(members.map((m) => m.job_title))}
      />
    </>
  );
}
