import { z } from "zod";
import { availabilityOptions, goalOptions, interestOptions, roleOptions, skillOptions } from "./catalog";

const httpsUrl = z.string().max(300).refine((value) => { if (!value) return true; try { return ["https:", "http:"].includes(new URL(value).protocol); } catch { return false; } }, "Enter an http or https URL.").default("");
export const profileInput = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().min(3).max(24).regex(/^[a-z0-9_]+$/),
  headline: z.string().trim().max(120).default(""), bio: z.string().trim().max(1000).default(""),
  location: z.string().trim().min(2).max(120),
  timezone: z.string().refine((value) => { try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; } }, "Choose a valid IANA time zone."),
  roles: z.array(z.string().refine((value) => roleOptions.includes(value))).min(1).max(11),
  skills: z.array(z.object({ name: z.string().refine((value) => skillOptions.includes(value)), level: z.enum(["Beginner", "Intermediate", "Advanced", "Expert"]) })).min(1).max(30),
  interests: z.array(z.string().refine((value) => interestOptions.includes(value))).min(1).max(10),
  goals: z.array(z.string().refine((value) => goalOptions.includes(value))).min(1).max(8),
  availability: z.string().refine((value) => availabilityOptions.includes(value)),
  hoursPerWeek: z.number().int().min(0).max(80), experience: z.number().int().min(0).max(80),
  workingStyle: z.enum(["Async-first", "Structured", "Flexible"]),
  openToWork: z.boolean(), github: httpsUrl, portfolio: httpsUrl,
  discoverable: z.boolean().default(true),
}).refine((value) => new Set(value.skills.map((skill) => skill.name)).size === value.skills.length, { message: "Skills must be unique.", path: ["skills"] });
export type ProfileInput = z.infer<typeof profileInput>;
