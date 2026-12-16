"use client";

import { Camera, ImagePlus, MoreHorizontal, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { ProfileMediaKind } from "@/lib/profile-media";

const MAX_IMAGE_BYTES = 1 * 1024 * 1024;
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
  const [menuOpen, setMenuOpen] = useState(false);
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
    setMenuOpen(false);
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

  function chooseUpload() {
    setMenuOpen(false);
    input.current?.click();
  }

  return (
    <div className={`profile-media-control ${compact ? "profile-media-control-compact" : ""}`}>
      <input ref={input} className="profile-media-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label={`Choose ${label}`} onChange={(event) => void upload(event.currentTarget.files?.[0])}/>
      <button type="button" className="profile-media-upload" disabled={pending} aria-busy={pending} onClick={chooseUpload} title={`Change ${label} · PNG, JPEG, or WebP · up to 1 MB`}>
        {kind === "avatar" ? <Camera size={compact ? 14 : 16}/> : <ImagePlus size={compact ? 14 : 16}/>}
        <span>{pending ? "Saving…" : compact ? "Change" : kind === "avatar" ? "Change photo" : "Change banner"}</span>
      </button>
      {value && <div className="profile-media-menu-wrap">
        <button type="button" className="profile-media-menu-trigger" disabled={pending} aria-label={`More options for ${label}`} aria-haspopup="menu" aria-expanded={menuOpen} title="More image options" onClick={() => setMenuOpen((open) => !open)}><MoreHorizontal size={17}/></button>
        {menuOpen && <div className="profile-media-menu" role="menu">
          <button type="button" role="menuitem" onClick={chooseUpload}><Upload size={14}/>Upload new image</button>
          <button type="button" role="menuitem" className="profile-media-menu-danger" onClick={() => void remove()}><Trash2 size={14}/>Remove image</button>
        </div>}
      </div>}
      {!compact && <span className="profile-media-limit">PNG, JPEG, WebP · max 1 MB</span>}
      {error && <span className="profile-media-error" role="alert">{error}</span>}
    </div>
  );
}
