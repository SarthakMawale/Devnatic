"use client";

import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { ProfileMediaKind } from "@/lib/profile-media";

const MAX_IMAGE_BYTES = 1024 * 1024;
const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function ProfileMediaUpload({
  kind,
  value,
  compact = false,
  onChange,
}: {
  kind: ProfileMediaKind;
  value?: string;
  compact?: boolean;
  onChange?: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const label = kind === "avatar" ? "profile photo" : "profile banner";

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Choose an image that is 1 MB or smaller.");
      if (input.current) input.current.value = "";
      return;
    }
    if (!acceptedTypes.has(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      if (input.current) input.current.value = "";
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/profile/media?kind=${kind}`, { method: "POST", headers: { "Content-Type": file.type }, body: file, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Could not update your ${label}.`);
      onChange?.(result.data.url as string);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Could not update your ${label}.`);
    } finally {
      setPending(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setError("");
    setPending(true);
    try {
      const response = await fetch(`/api/profile/media?kind=${kind}`, { method: "DELETE", cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Could not remove your ${label}.`);
      onChange?.((result.data.url as string | null | undefined) || null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Could not remove your ${label}.`);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`profile-media-control ${compact ? "profile-media-control-compact" : ""}`}>
      <input ref={input} className="profile-media-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label={`Choose ${label}`} onChange={(event) => void upload(event.currentTarget.files?.[0])}/>
      <button type="button" className="profile-media-upload" disabled={pending} aria-busy={pending} onClick={() => input.current?.click()} title={`${kind === "avatar" ? "Change profile photo" : "Change profile banner"} · PNG, JPEG, or WebP · up to 1 MB`}>
        {kind === "avatar" ? <Camera size={compact ? 14 : 16}/> : <ImagePlus size={compact ? 14 : 16}/>}
        <span>{pending ? "Saving…" : compact ? "Change" : kind === "avatar" ? "Change photo" : "Change banner"}</span>
      </button>
      {value && <button type="button" className="profile-media-remove" disabled={pending} aria-label={`Remove ${label}`} title={`Remove ${label}`} onClick={() => void remove()}><Trash2 size={14}/></button>}
      {!compact && <span className="profile-media-limit">PNG, JPEG, WebP · max 1 MB</span>}
      {error && <span className="profile-media-error" role="alert">{error}</span>}
    </div>
  );
}
