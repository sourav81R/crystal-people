import { getClaims, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AvatarUploader from "@/components/profile/avatar-uploader";
import { MobileEditor } from "@/components/profile/mobile-editor";

export default async function ProfilePage() {
  const [profile, claims, supabase] = await Promise.all([requireProfile(), getClaims(), createClient()]);
  const { data: signed } = profile.avatar_path ? await supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 300) : { data: null };

  const details: Array<[string, React.ReactNode]> = [
    ["Email", typeof claims?.email === "string" ? claims.email : undefined],
    ["Mobile", <MobileEditor key="mobile" initial={profile.mobile} />],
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
          <p className="lede">Your details come from your site&apos;s records. You can change your photo and mobile number.</p>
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
