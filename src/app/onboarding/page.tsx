import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Globe2 } from "lucide-react";
import { Logo } from "@/components/brand";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { currentSession } from "@/server/session";
import { authConfigured } from "@/lib/auth";
import { findProfile } from "@/server/profile-repository";
import { newProfile } from "@/lib/catalog";
import { LoadingState } from "@/components/loading-state";
export const metadata = { title: "Create your profile" };
async function ProfileEditor() { if (!authConfigured()) return <div className="empty-state"><h1>Account services need setup.</h1><p>Set up PostgreSQL and authentication to create a real profile. Your information will then save to your account.</p><Link className="button button-white" href="/setup">View setup guide</Link></div>; const session = await currentSession(); if (!session) redirect("/login"); const profile = await findProfile(session.user.id); return <OnboardingWizard initial={profile || newProfile(session.user)}/>; }
export default function Page() { return <main id="main-content" className="onboarding-page"><header><Logo small/><span><Globe2 size={13}/> Building everywhere</span></header><Link href="/dashboard" className="onboarding-back"><ArrowLeft size={13}/> Back to workspace</Link><Suspense fallback={<LoadingState label="Loading your profile..." className="loading-state-profile"/>}><ProfileEditor/></Suspense><footer>DEVNATIC · BUILD. CONNECT. CREATE.</footer></main>; }
