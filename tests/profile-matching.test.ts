import test from "node:test";
import assert from "node:assert/strict";
import { profileInput } from "../src/lib/profile-schema";
import { newProfile } from "../src/lib/catalog";
import { compatibility, defaultWeights } from "../src/lib/matching";
import { utcOffsetForZone } from "../src/lib/timezone";

const profile = { ...newProfile({ id: "test-member", name: "Test Member" }), username: "test_member", location: "Test City, Test Country", roles: ["Frontend Developer"], skills: [{ name: "React", level: "Advanced" as const, evidence: "Self-reported" as const }], interests: ["Web development"], goals: ["Find coding partners"], timezone: "Asia/Kolkata", github: "", portfolio: "" };

test("profile input permits a real member to opt out of discovery", () => {
  const parsed = profileInput.parse({ ...profile, discoverable: false, id: "ignored-client-id" });
  assert.equal(parsed.discoverable, false);
  assert.equal("id" in parsed, false);
  assert.equal("evidence" in parsed.skills[0], false);
});
test("profile input rejects duplicate skills and executable links", () => {
  assert.equal(profileInput.safeParse({ ...profile, skills: [...profile.skills, ...profile.skills] }).success, false);
  assert.equal(profileInput.safeParse({ ...profile, portfolio: "javascript:alert(1)" }).success, false);
});
test("profile input rejects unsupported roles and invalid time zones", () => {
  assert.equal(profileInput.safeParse({ ...profile, roles: ["Unlisted role"] }).success, false);
  assert.equal(profileInput.safeParse({ ...profile, timezone: "Unknown/Nowhere" }).success, false);
});
test("fractional UTC offsets and daylight saving time are respected", () => {
  assert.equal(utcOffsetForZone("Asia/Kolkata", new Date("2026-01-01T00:00:00Z")), 5.5);
  assert.equal(utcOffsetForZone("Asia/Kathmandu", new Date("2026-01-01T00:00:00Z")), 5.75);
  assert.equal(utcOffsetForZone("America/New_York", new Date("2026-01-01T00:00:00Z")), -5);
  assert.equal(utcOffsetForZone("America/New_York", new Date("2026-07-01T00:00:00Z")), -4);
});
test("matching ignores stale stored offsets and explains unavailable schedules", () => {
  const result = compatibility(profile, { ...profile, utcOffset: 12 });
  assert.equal(result.timezoneDifference, 0);
  assert.equal(result.parts.availability, 0);
  assert.match(result.reasons[2], /Availability needs/);
});
test("matching weights must contribute a finite positive total", () => {
  assert.throws(() => compatibility(profile, profile, { ...defaultWeights, skills: -1 }));
  assert.throws(() => compatibility(profile, profile, { ...defaultWeights, interests: Number.NaN }));
  assert.throws(() => compatibility(profile, profile, { skills: 0, interests: 0, complementary: 0, availability: 0, experience: 0, workingStyle: 0 }));
});
test("matching score is bounded and complementary skills reflect actual toolkit differences", () => {
  const result = compatibility(profile, { ...profile, skills: [{ name: "Python", level: "Expert", evidence: "Self-reported" }] });
  assert.deepEqual(result.complementarySkills, ["Python"]);
  assert.deepEqual(result.sharedSkills, []);
  assert.ok(result.score >= 0 && result.score <= 100);
});
