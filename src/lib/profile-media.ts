export type ProfileMediaKind = "avatar" | "banner";

export function profileMediaUrl(userId: string, kind: ProfileMediaKind, version = Date.now()) {
  const query = new URLSearchParams({ userId, kind, v: String(version) });
  return `/api/profile/media?${query.toString()}`;
}
