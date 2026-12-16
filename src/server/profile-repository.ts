import { getPrisma } from "@/lib/prisma";
import type { ProfileInput } from "@/lib/profile-schema";
import type { Developer } from "@/lib/types";
import { profileMediaUrl } from "@/lib/profile-media";

export async function findProfile(userId: string): Promise<Developer | null> {
  const user = await getPrisma().user.findUnique({ where: { id: userId }, include: { profile: true, profileMedia: { select: { avatarMime: true, updatedAt: true } }, userRoles: true, userSkills: { include: { skill: true } }, userInterests: { include: { interest: true } } } });
  if (!user?.profile) return null;
  const profile = user.profile;
  const avatarUrl = user.profileMedia?.avatarMime ? profileMediaUrl(userId, "avatar", user.profileMedia.updatedAt.getTime()) : user.image || undefined;
  return { id: user.id, username: profile.username, name: user.name, headline: profile.headline, bio: profile.bio, roles: user.userRoles.map((row) => row.role), skills: user.userSkills.map((row) => ({ name: row.skill.name, level: row.level as Developer["skills"][number]["level"], evidence: "Self-reported" })), interests: user.userInterests.map((row) => row.interest.name), goals: profile.goals, availability: profile.availability, hoursPerWeek: profile.hoursPerWeek, timezone: profile.timezone || "UTC", utcOffset: profile.utcOffset, location: [profile.city, profile.country].filter(Boolean).join(", "), experience: profile.experienceYears, workingStyle: profile.workingStyle, openToWork: profile.openToWork, github: profile.githubUrl || undefined, portfolio: profile.portfolioUrl || undefined, avatarUrl, bannerUrl: profile.bannerUrl || undefined, discoverable: profile.discoverable };
}
export async function saveProfile(userId: string, input: ProfileInput) {
  const db = getPrisma();
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { name: input.name } });
    const [city, ...country] = input.location.split(",").map((part) => part.trim());
    const media = await tx.profileMedia.findUnique({ where: { userId }, select: { bannerMime: true, updatedAt: true } });
    const bannerUrl = media?.bannerMime ? profileMediaUrl(userId, "banner", media.updatedAt.getTime()) : null;
    const data = { username: input.username, headline: input.headline, bio: input.bio, city, country: country.join(", ") || null, timezone: input.timezone, availability: input.availability, hoursPerWeek: input.hoursPerWeek, experienceYears: input.experience, workingStyle: input.workingStyle, openToWork: input.openToWork, goals: [...new Set(input.goals)], githubUrl: input.github || null, portfolioUrl: input.portfolio || null, discoverable: input.discoverable, bannerUrl };
    await tx.profile.upsert({ where: { userId }, create: { ...data, userId }, update: data });
    await tx.userRole.deleteMany({ where: { userId } });
    await tx.userRole.createMany({ data: [...new Set(input.roles)].map((role) => ({ userId, role })) });
    await tx.userSkill.deleteMany({ where: { userId } });
    for (const entry of input.skills) {
      const skill = await tx.skill.upsert({ where: { name: entry.name }, create: { name: entry.name, category: "TOOLKIT" }, update: {} });
      await tx.userSkill.create({ data: { userId, skillId: skill.id, level: entry.level, evidence: "SELF_REPORTED" } });
    }
    await tx.userInterest.deleteMany({ where: { userId } });
    for (const name of new Set(input.interests)) {
      const interest = await tx.interest.upsert({ where: { name }, create: { name }, update: {} });
      await tx.userInterest.create({ data: { userId, interestId: interest.id } });
    }
  });
  return findProfile(userId);
}
