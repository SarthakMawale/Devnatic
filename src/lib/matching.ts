import type { Developer } from "./types";
import { utcOffsetForZone } from "./timezone";

export const defaultWeights = {
  skills: 30,
  interests: 20,
  complementary: 20,
  availability: 15,
  experience: 10,
  workingStyle: 5,
};
export type MatchWeights = typeof defaultWeights;
const normalized = (values: string[]) =>
  new Set(values.map((s) => s.trim().toLowerCase()));
const overlap = (a: string[], b: string[]) => {
  const other = normalized(b);
  return a.filter((s) => other.has(s.toLowerCase()));
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Initial product heuristic, not a validated prediction of collaboration success. */
export function compatibility(
  viewer: Developer,
  candidate: Developer,
  weights: MatchWeights = defaultWeights,
) {
  if (
    Object.values(weights).some((w) => !Number.isFinite(w) || w < 0) ||
    Object.values(weights).reduce((a, b) => a + b, 0) === 0
  )
    throw new Error(
      "Matching weights must be nonnegative and have a positive total.",
    );
  const skills = viewer.skills.map((s) => s.name);
  const candidateSkills = candidate.skills.map((s) => s.name);
  const sharedSkills = overlap(skills, candidateSkills);
  const sharedInterests = overlap(viewer.interests, candidate.interests);
  const complementarySkills = candidateSkills.filter(
    (s) => !normalized(skills).has(s.toLowerCase()),
  );
  const sharedGoals = overlap(viewer.goals, candidate.goals);
  const referenceDate = new Date();
  const delta = Math.abs(utcOffsetForZone(viewer.timezone, referenceDate) - utcOffsetForZone(candidate.timezone, referenceDate)) % 24;
  const timezoneDifference = Math.min(delta, 24 - delta);
  const available =
    viewer.availability !== "Not currently available" &&
    candidate.availability !== "Not currently available";
  const capacityOverlap =
    Math.min(viewer.hoursPerWeek, candidate.hoursPerWeek) /
    Math.max(1, viewer.hoursPerWeek, candidate.hoursPerWeek);
  const parts = {
    skills: skills.length ? sharedSkills.length / skills.length : 0,
    interests: viewer.interests.length
      ? sharedInterests.length / viewer.interests.length
      : 0,
    complementary:
      Math.min(complementarySkills.length / 3, 1) *
      (sharedInterests.length || sharedGoals.length ? 1 : 0.5),
    availability: available
      ? 0.6 * capacityOverlap + 0.4 * clamp(1 - timezoneDifference / 12)
      : 0,
    experience: clamp(
      1 - Math.abs(viewer.experience - candidate.experience) / 10,
    ),
    workingStyle: viewer.workingStyle === candidate.workingStyle ? 1 : 0,
  };
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const score = Math.round(
    (Object.entries(parts).reduce(
      (sum, [key, value]) => sum + value * weights[key as keyof MatchWeights],
      0,
    ) /
      total) *
      100,
  );
  const reasons = [
    sharedInterests.length
      ? `You both care about ${sharedInterests.slice(0, 2).join(" and ").toLowerCase()}.`
      : "Different interests could bring a fresh perspective.",
    complementarySkills.length
      ? `${candidate.name.split(" ")[0]} brings ${complementarySkills.slice(0, 2).join(" and ")} to complement your toolkit.`
      : "Your technical toolkits have a lot in common.",
    available
      ? `Up to ${Math.min(viewer.hoursPerWeek, candidate.hoursPerWeek)} hours of weekly capacity in common; ${timezoneDifference}h time zone difference.`
      : "Availability needs a conversation before you collaborate.",
  ];
  return {
    score,
    parts,
    sharedSkills,
    sharedInterests,
    complementarySkills,
    sharedGoals,
    timezoneDifference,
    reasons,
  };
}
