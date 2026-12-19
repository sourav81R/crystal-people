import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AvatarUploader from "@/components/profile/avatar-uploader";

export default async function ProfilePage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const [{ data: signed }, { data: auth }] = await Promise.all([
    profile.avatar_path ? supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 300) : Promise.resolve({ data: null }),
    supabase.auth.getUser(),
  ]);

  const details: Array<[string, string | null | undefined]> = [
    ["Email", auth.user?.email],
    ["Role", profile.role === "manager" ? "Manager" : "Team member"],
    ["Job title", profile.job_title],
    ["Department", profile.department],
    ["Site", profile.site],
  ];

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Your account</p>
          <h1>Profile</h1>
          <p className="lede">Your details come from your site&apos;s records. You can change your photo.</p>
        </div>
      </header>
      <div className="profile-grid">
        <section className="card profile-side">
          <AvatarUploader name={profile.full_name} initialUrl={signed?.signedUrl ?? null} />
          <h2>{profile.full_name}</h2>
          <span className="muted" style={{ fontSize: 14 }}>{profile.job_title ?? (profile.role === "manager" ? "Manager" : "Team member")}</span>
        </section>
        <section className="card card-pad">
          <dl className="detail-list">
            {details.filter(([, value]) => value).map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
