import { Suspense } from "react";
import { PasswordForm } from "@/components/password-form";
import { LoadingState } from "@/components/loading-state";
export const metadata = { title: "Choose a password" };
export default function Page() { return <Suspense fallback={<LoadingState label="Preparing password reset..." variant="page"/>}><PasswordForm reset/></Suspense>; }
