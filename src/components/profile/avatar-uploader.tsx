"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, LoaderCircle, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

export default function AvatarUploader({ name, initialUrl }: { name: string; initialUrl: string | null }) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setMessage("");
    setConfirming(false);
    setBusy("upload");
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
      setBusy(null);
      event.target.value = "";
    }
  }

  async function remove() {
    setMessage("");
    setBusy("remove");
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      setUrl(null);
      setConfirming(false);
      setMessage("Photo removed. Your initials are shown instead.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove the photo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Avatar name={name} src={url} size="xl" />

      {confirming ? (
        <div className="photo-confirm" role="group" aria-label="Confirm photo removal">
          <span>Remove your photo?</span>
          <div className="photo-actions">
            <button type="button" className="btn btn-sm btn-danger" onClick={remove} disabled={busy !== null} autoFocus>
              {busy === "remove" ? <><LoaderCircle size={15} className="spin" aria-hidden="true" /> Removing…</> : <><Trash2 size={15} aria-hidden="true" /> Yes, remove</>}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirming(false)} disabled={busy !== null}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="photo-actions">
          <label className="btn btn-secondary btn-sm upload-label">
            {busy === "upload" ? <><LoaderCircle size={15} className="spin" aria-hidden="true" /> Uploading…</> : <><Camera size={15} aria-hidden="true" /> {url ? "Change photo" : "Add photo"}</>}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy !== null} aria-label="Upload a profile photo" />
          </label>
          {url && (
            <button
              type="button"
              className="photo-remove"
              onClick={() => { setMessage(""); setConfirming(true); }}
              disabled={busy !== null}
              aria-label="Remove profile photo"
              title="Remove photo"
            >
              <Trash2 size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <small className="muted" style={{ fontSize: 12.5 }}>JPEG, PNG or WebP · up to 2 MB · private</small>
      {message && <span role="status" style={{ fontSize: 13 }}>{message}</span>}
    </>
  );
}
