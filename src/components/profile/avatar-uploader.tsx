"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, LoaderCircle } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

export default function AvatarUploader({ name, initialUrl }: { name: string; initialUrl: string | null }) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setMessage("");
    setBusy(true);
    const form = new FormData();
    form.set("avatar", file);
    try {
      const response = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      setUrl(json.data.url);
      setMessage("Profile photo updated.");
      router.refresh(); // so the account menu in the top bar shows the new photo too
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  return (
    <>
      <Avatar name={name} src={url} size="xl" />
      <label className="btn btn-secondary btn-sm upload-label">
        {busy ? <><LoaderCircle size={15} className="spin" aria-hidden="true" /> Uploading…</> : <><Camera size={15} aria-hidden="true" /> Change photo</>}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} aria-label="Upload a profile photo" />
      </label>
      <small className="muted" style={{ fontSize: 12.5 }}>JPEG, PNG or WebP · up to 2 MB · private</small>
      {message && <span role="status" style={{ fontSize: 13 }}>{message}</span>}
    </>
  );
}
