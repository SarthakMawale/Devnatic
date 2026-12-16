import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import type { Developer } from "@/lib/types";
import { profileMediaUrl } from "@/lib/profile-media";

export function profileIncludes() { return { user: { include: { profileMedia: { select: { avatarMime: true, updatedAt: true } }, userRoles: true, userSkills: { include: { skill: true } }, userInterests: { include: { interest: true } } } } } as const; }
export function toDeveloper(record: { username: string; headline: string; bio: string; city: string | null; country: string | null; timezone: string | null; utcOffset: number; availability: string; hoursPerWeek: number; experienceYears: number; workingStyle: string; openToWork: boolean; githubUrl: string | null; portfolioUrl: string | null; bannerUrl: string | null; user: { id: string; name: string; image: string | null; profileMedia?: { avatarMime: string | null; updatedAt: Date } | null; userRoles: { role: string }[]; userSkills: { level: string; evidence: string; skill: { name: string } }[]; userInterests: { interest: { name: string } }[] }; goals: string[] }): Developer {
  const avatarUrl = record.user.profileMedia?.avatarMime ? profileMediaUrl(record.user.id, "avatar", record.user.profileMedia.updatedAt.getTime()) : record.user.image || undefined;
  return { id: record.user.id, username: record.username, name: record.user.name, headline: record.headline, bio: record.bio, roles: record.user.userRoles.map((item) => item.role), skills: record.user.userSkills.map((item) => ({ name: item.skill.name, level: item.level as Developer["skills"][number]["level"], evidence: item.evidence as Developer["skills"][number]["evidence"] })), interests: record.user.userInterests.map((item) => item.interest.name), goals: record.goals, availability: record.availability, hoursPerWeek: record.hoursPerWeek, timezone: record.timezone || "UTC", utcOffset: record.utcOffset, location: [record.city, record.country].filter(Boolean).join(", "), experience: record.experienceYears, workingStyle: record.workingStyle, openToWork: record.openToWork, github: record.githubUrl || undefined, portfolio: record.portfolioUrl || undefined, avatarUrl, bannerUrl: record.bannerUrl || undefined };
}
export async function listPublicProfiles(input: { viewerId: string; query?: string; role?: string; skill?: string; availability?: string; skip?: number; take?: number }) {
  const db = getPrisma();
  const blocked = await db.userBlock.findMany({
    where: {
      OR: [{ actorId: input.viewerId },
      { targetId: input.viewerId }]
    },
    select: { actorId: true, targetId: true }
  });
  const excluded = [...new Set(blocked.map((item) => item.actorId === input.viewerId ? item.targetId : item.actorId))];
  const where: Prisma.ProfileWhereInput = { discoverable: true, userId: { notIn: [input.viewerId, ...excluded] }, user: { is: { ...(input.role ? { userRoles: { some: { role: input.role } } } : {}), ...(input.skill ? { userSkills: { some: { skill: { name: input.skill } } } } : {}) } }, ...(input.availability ? { availability: input.availability } : {}), ...(input.query ? { OR: [{ headline: { contains: input.query, mode: "insensitive" } }, { bio: { contains: input.query, mode: "insensitive" } }, { city: { contains: input.query, mode: "insensitive" } }, { country: { contains: input.query, mode: "insensitive" } }, { user: { is: { name: { contains: input.query, mode: "insensitive" } } } }, { user: { is: { userSkills: { some: { skill: { name: { contains: input.query, mode: "insensitive" } } } } } } }] } : {}) };
  const profiles = await db.profile.findMany({ where, include: profileIncludes(), orderBy: [{ openToWork: "desc" }, { updatedAt: "desc" }, { username: "asc" }], skip: input.skip || 0, take: Math.min(input.take || 24, 48) });
  const visibleUser = { profile: { discoverable: true }, id: { notIn: excluded } };
  const [roles, skills] = await Promise.all([db.userRole.findMany({ where: { user: visibleUser }, distinct: ["role"], select: { role: true }, orderBy: { role: "asc" } }), db.skill.findMany({ where: { users: { some: { user: visibleUser } } }, select: { name: true }, orderBy: { name: "asc" } })]);
  return { developers: profiles.map((profile) => toDeveloper(profile)), roles: roles.map((item) => item.role), skills: skills.map((item) => item.name) };
}
