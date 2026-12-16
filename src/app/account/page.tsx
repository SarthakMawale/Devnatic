import { redirect } from "next/navigation";
import { Suspense } from "react";
import { authConfigured } from "@/lib/auth";
import { currentSession } from "@/server/session";
import { findProfile } from "@/server/profile-repository";
import { LoadingState } from "@/components/loading-state";
async function AccountRedirect() { if (!authConfigured()) return redirect("/setup"); const session = await currentSession(); if (!session) return redirect("/login"); const profile = await findProfile(session.user.id); return redirect(profile ? "/dashboard" : "/onboarding"); }
export default function Page() { return <Suspense fallback={<LoadingState label="Opening your account..." variant="page"/>}><AccountRedirect/></Suspense>; }
