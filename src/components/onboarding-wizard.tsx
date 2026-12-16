"use client";
import { ArrowLeft, ArrowRight, Check, Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { availabilityOptions, goalOptions, interestOptions, roleOptions, skillOptions } from "@/lib/catalog";
import { profileInput } from "@/lib/profile-schema";
import type { Developer, Proficiency } from "@/lib/types";
import { Avatar } from "./brand";
import { LoadingIndicator } from "./loading-state";
import { ProfileMediaUpload } from "./profile-media-upload";

const steps = ["Identity", "Roles", "Skills", "Interests", "Goals", "Availability", "Review"];
const titles = ["Let’s start with you.", "What do you do?", "What’s in your toolkit?", "What keeps you curious?", "What are you here to build?", "Make room for great things.", "This looks like you."];
export function OnboardingWizard({ initial }: { initial: Developer }) {
  const [draft, setDraft] = useState(initial);
  const update = (patch: Partial<Developer>) => setDraft((current) => ({ ...current, ...patch }));
  const [step, setStep] = useState(0); const [done, setDone] = useState(false); const [query, setQuery] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const stepScroll = useRef<HTMLDivElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepScroll.current?.scrollTo({ top: 0, behavior: "auto" });
    stepHeading.current?.focus({ preventScroll: true });
  }, [step]);
  function changeStep(next: number) {
    setError("");
    setQuery("");
    setStep(next);
  }
  const selected = step === 1 ? draft.roles : step === 2 ? draft.skills.map((skill) => skill.name) : step === 3 ? draft.interests : draft.goals;
  const options = step === 1 ? roleOptions : step === 2 ? skillOptions.filter((skill) => skill.toLowerCase().includes(query.toLowerCase())) : step === 3 ? interestOptions : goalOptions;
  function toggle(value: string) {
    const values = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
    if (step === 1) update({ roles: values });
    else if (step === 2) update({ skills: values.map((name) => draft.skills.find((skill) => skill.name === name) || { name, level: "Beginner", evidence: "Self-reported" }) });
    else if (step === 3) update({ interests: values });
    else update({ goals: values });
  }
  const input = { ...draft, github: draft.github || "", portfolio: draft.portfolio || "" };
  const validation = profileInput.safeParse(input);
  const canContinue = step === 0 ? draft.name.trim().length >= 2 && /^[a-z0-9_]{3,24}$/.test(draft.username) && draft.location.trim().length >= 2 && !!draft.timezone : step >= 1 && step <= 4 ? selected.length > 0 : true;
  async function finish() {
    setError("");
    if (!validation.success) { setError(validation.error.issues[0].message); return; }
    setPending(true);
    try {
      const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(validation.data) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error || payload.message || "Couldn’t save your profile.");
      setDone(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn’t save your profile."); }
    finally { setPending(false); }
  }
  if (done) return <div className="onboarding-complete"><span className="complete-icon"><Check size={26}/></span><span className="section-kicker"><Sparkles size={13}/> PROFILE SAVED</span><h2>Your people are<br/><span>waiting to be found.</span></h2><p>Your profile is saved to your account. Matching now uses the skills, interests and availability you selected.</p><Link href="/matches" className="button button-white">See your matches <ArrowRight size={15}/></Link></div>;
  return <form className="onboarding-card" aria-labelledby="onboarding-step-title" data-step={steps[step]} onSubmit={(event) => { event.preventDefault(); if (pending) return; if (step === 6) void finish(); else if (canContinue) changeStep(step + 1); }}>
    <div className="onboarding-card-heading">
    <div className="modal-header"><span className="section-kicker"><Sparkles size={13}/> MAKE IT YOURS · {step + 1} / 7</span><h2 id="onboarding-step-title" ref={stepHeading} tabIndex={-1}>{titles[step]}</h2><p>{step === 0 ? "A few details help people find the real you." : step === 6 ? "A final look before your next great connection." : "Choose what feels like you. You can always change it later."}</p></div>
    <p className="storage-note">Signed in · Changes save to your account when you finish.</p>
    <div className="onboarding-progress" aria-label={`Step ${step + 1} of 7`}>{steps.map((label, index) => <span key={label} className={index <= step ? "active" : ""} title={label}/>)}</div>
    </div>
    <div className="onboarding-step-scroll" ref={stepScroll} role="region" aria-labelledby="onboarding-step-title" tabIndex={0}>
    <div className="onboarding-step-content" key={step}>
    {step === 0 ? <div className="onboarding-form">
      <div className="avatar-picker"><Avatar name={draft.name} src={draft.avatarUrl} size={54}/><div className="profile-appearance-setup"><ProfileMediaUpload kind="avatar" value={draft.avatarUrl} compact onChange={(avatarUrl) => update({ avatarUrl: avatarUrl || undefined })}/><ProfileMediaUpload kind="banner" value={draft.bannerUrl} compact onChange={(bannerUrl) => update({ bannerUrl: bannerUrl || undefined })}/><span>PNG, JPEG, WebP · each image up to 1 MB</span></div></div>
      <div className="form-field"><label htmlFor="full-name">Full name</label><input id="full-name" value={draft.name} onChange={(event) => update({ name: event.target.value })} autoComplete="name" required minLength={2} maxLength={80}/></div>
      <div className="form-field"><label htmlFor="username">Username</label><input id="username" value={draft.username} onChange={(event) => update({ username: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} autoComplete="username" minLength={3} maxLength={24} required/><span className="field-hint">Public profile username · @{draft.username}</span></div>
      <div className="form-grid"><div className="form-field"><label htmlFor="location">City, country</label><input id="location" value={draft.location} onChange={(event) => update({ location: event.target.value })} placeholder="City, country" required maxLength={120}/></div><div className="form-field"><label htmlFor="timezone">Time zone</label><select id="timezone" value={draft.timezone} onChange={(event) => update({ timezone: event.target.value })}>{Intl.supportedValuesOf("timeZone").concat("UTC").map((zone) => <option key={zone}>{zone}</option>)}</select></div></div>
      <div className="form-field"><label htmlFor="headline">A short headline</label><input id="headline" maxLength={120} value={draft.headline} onChange={(event) => update({ headline: event.target.value })}/></div>
    </div> : step >= 1 && step <= 4 ? <>
      {step === 2 && <label className="workspace-search community-search"><Search size={13}/><input placeholder="Search skills" aria-label="Search skills" value={query} onChange={(event) => setQuery(event.target.value)}/></label>}
      <div className="chip-select">{options.map((option) => <button type="button" key={option} className={selected.includes(option) ? "selected" : ""} aria-pressed={selected.includes(option)} onClick={() => toggle(option)}>{selected.includes(option) && <Check size={11}/>} {option}</button>)}</div>
      {step === 2 && <div className="skill-levels">{draft.skills.map((skill) => <div className="skill-level-row" key={skill.name}><span>{skill.name}</span><select aria-label={`${skill.name} proficiency`} value={skill.level} onChange={(event) => update({ skills: draft.skills.map((item) => item.name === skill.name ? { ...item, level: event.target.value as Proficiency } : item) })}>{["Beginner", "Intermediate", "Advanced", "Expert"].map((level) => <option key={level}>{level}</option>)}</select></div>)}<p className="storage-note">Skills are self-reported. Adding a level doesn’t verify a skill.</p></div>}
    </> : step === 5 ? <div className="onboarding-form">
      <div className="form-field"><label htmlFor="availability">Availability</label><select id="availability" value={draft.availability} onChange={(event) => update({ availability: event.target.value })}>{availabilityOptions.map((item) => <option key={item}>{item}</option>)}</select></div>
      <div className="form-grid"><div className="form-field"><label htmlFor="hours">Hours per week</label><input id="hours" type="number" min={0} max={80} value={draft.hoursPerWeek} onChange={(event) => update({ hoursPerWeek: Number(event.target.value) })}/></div><div className="form-field"><label htmlFor="experience">Years of experience</label><input id="experience" type="number" min={0} max={80} value={draft.experience} onChange={(event) => update({ experience: Number(event.target.value) })}/></div></div>
      <div className="form-field"><label htmlFor="working-style">Working style</label><select id="working-style" value={draft.workingStyle} onChange={(event) => update({ workingStyle: event.target.value })}>{["Async-first", "Structured", "Flexible"].map((item) => <option key={item}>{item}</option>)}</select></div>
      <div className="form-field"><label htmlFor="bio">A little about you</label><textarea id="bio" maxLength={1000} value={draft.bio} onChange={(event) => update({ bio: event.target.value })}/></div>
      <div className="form-field"><label htmlFor="portfolio">Portfolio URL (optional)</label><input id="portfolio" type="url" placeholder="https://your-site.com" value={draft.portfolio || ""} onChange={(event) => update({ portfolio: event.target.value })}/></div>
      <label className="checkbox-label"><input type="checkbox" checked={draft.openToWork} onChange={(event) => update({ openToWork: event.target.checked })}/> Open to work and collaboration</label>
      <label className="checkbox-label"><input type="checkbox" checked={draft.discoverable ?? true} onChange={(event) => update({ discoverable: event.target.checked })}/> Let signed-in members discover and view my profile</label>
    </div> : <div className="onboarding-review"><Avatar name={draft.name} src={draft.avatarUrl} size={62}/><h3>{draft.name} <span>@{draft.username}</span></h3><p>{draft.headline}</p><dl><dt>Roles</dt><dd>{draft.roles.join(", ")}</dd><dt>Skill DNA</dt><dd>{draft.skills.map((skill) => `${skill.name} (${skill.level})`).join(", ")}</dd><dt>Interests</dt><dd>{draft.interests.join(", ")}</dd><dt>Goals</dt><dd>{draft.goals.join(", ")}</dd><dt>Availability</dt><dd>{draft.availability} · {draft.hoursPerWeek}h / week · {draft.workingStyle}</dd><dt>Visibility</dt><dd>{draft.discoverable === false ? "Hidden from discovery" : "Discoverable by members"}</dd></dl></div>}
    </div>
    </div>
    <div className="onboarding-card-actions">
    {error && <p className="field-error" role="alert">{error}</p>}
    <div className="onboarding-footer">{step > 0 ? <button type="button" className="button button-ghost" disabled={pending} onClick={() => changeStep(step - 1)}><ArrowLeft size={14}/> Back</button> : <Link href="/dashboard" className="button button-ghost">Back to workspace</Link>}<button className="button button-white" aria-busy={pending} disabled={!canContinue || pending} type="submit">{pending ? <><LoadingIndicator className="loading-indicator-inline"/>Saving...</> : step === 6 ? "Save profile" : "Continue"}<ArrowRight size={14}/></button></div>
    </div>
  </form>;
}
